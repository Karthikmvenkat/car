import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma, VendorStatus, VendorTokenType } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes, randomInt } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import {
  VENDOR_REGISTRATION_MESSAGE,
  normalizeGst,
  normalizeMobile,
} from './vendor.constants';
import {
  ApproveVendorDto,
  RegisterVendorDto,
  RejectVendorDto,
  VendorChangePasswordDto,
  VendorForgotPasswordDto,
  VendorLoginDto,
  VendorResetPasswordDto,
  VendorUpdateProfileDto,
} from './dto/vendor.dto';
import { VendorMailService } from './vendor-mail.service';

const VENDOR_STATUSES: VendorStatus[] = ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'];
const TOKEN_TTL_HOURS = { SETUP: 72, RESET: 2 } as const;

const vendorPublicSelect = {
  id: true,
  registrationId: true,
  businessName: true,
  contactPerson: true,
  email: true,
};

function generateTempPassword() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let body = '';
  for (let i = 0; i < 10; i++) body += alphabet[randomInt(0, alphabet.length)];
  return `Pd4u-${body}`;
}

const hashToken = (raw: string) => createHash('sha256').update(raw).digest('hex');

@Injectable()
export class VendorAccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly mail: VendorMailService,
  ) {}

  // ── Helpers ──────────────────────────────────────────────────────────────

  private async generateRegistrationId(): Promise<string> {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    for (let attempt = 0; attempt < 15; attempt++) {
      const candidate = `VND-${date}-${randomInt(1000, 10000)}`;
      const exists = await this.prisma.vendor.findUnique({ where: { registrationId: candidate }, select: { id: true } });
      if (!exists) return candidate;
    }
    return `VND-${date}-${randomBytes(3).toString('hex').toUpperCase()}`;
  }

  /**
   * Remove a vendor for good.
   *
   * A vendor owns Vehicle rows, and those are cars on the website. Deleting
   * the vendor would orphan or destroy live listings, which is not something
   * an admin should be able to do by clicking one button in a list. So the
   * delete is refused while any vehicle is attached, and the message says
   * what to clear first. Their sign-in and tokens go with them, because a
   * deleted vendor must not keep access.
   */
  async remove(id: string, actorId?: string) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id },
      include: { _count: { select: { vehicles: true } } },
    });
    if (!vendor) throw new NotFoundException('Vendor not found.');

    if (vendor._count.vehicles > 0) {
      throw new BadRequestException(
        `This vendor still has ${vendor._count.vehicles} vehicle${vendor._count.vehicles === 1 ? '' : 's'} on PrimeDrive4U. ` +
          'Remove or reassign those listings first, then delete the vendor.',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.vendorToken.deleteMany({ where: { vendorId: id } });
      await tx.vendorBrand.deleteMany({ where: { vendorId: id } });
      await tx.vendor.delete({ where: { id } });
      if (vendor.userId) {
        await tx.user.delete({ where: { id: vendor.userId } }).catch(() => undefined);
      }
    });

    await this.audit(actorId, 'vendor.deleted', id, {
      registrationId: vendor.registrationId,
      businessName: vendor.businessName,
      email: vendor.email,
      status: vendor.status,
    });

    return { deleted: true, businessName: vendor.businessName };
  }

  private async audit(actorId: string | undefined, action: string, entityId: string | undefined, metadata: Record<string, unknown>) {
    try {
      await this.prisma.auditLog.create({
        data: { userId: actorId ?? null, action, entity: 'Vendor', entityId: entityId ?? null, metadata: metadata as Prisma.InputJsonValue },
      });
    } catch {
      // Auditing must never break the business action.
    }
  }

  private async issueToken(vendorId: string, userId: string, type: VendorTokenType) {
    const raw = randomBytes(32).toString('hex');
    const expiresInHours = TOKEN_TTL_HOURS[type];
    const expiresAt = new Date(Date.now() + expiresInHours * 3600 * 1000);
    await this.prisma.vendorToken.create({
      data: { vendorId, userId, type, tokenHash: hashToken(raw), expiresAt },
    });
    const query = type === 'SETUP' ? 'setup' : 'reset';
    return { raw, expiresInHours, setupPath: `/vendor/reset-password?token=${raw}&type=${query}` };
  }

  private async findValidToken(raw: string) {
    if (!raw || raw.length < 20) return null;
    const record = await this.prisma.vendorToken.findUnique({
      where: { tokenHash: hashToken(raw) },
      include: { vendor: { include: { user: true } } },
    });
    if (!record || record.usedAt || record.expiresAt.getTime() <= Date.now()) return null;
    if (!record.vendor || record.vendor.status !== 'APPROVED' || !record.vendor.user) return null;
    return record;
  }

  // ── Public registration ──────────────────────────────────────────────────

  /**
   * The signed-in person's own vendor application, if they have one.
   *
   * Applications are matched to a person by email rather than by account,
   * because the form can be filled in before an account exists and the
   * Master Admin team works from the email address. Looking it up the same
   * way is what lets someone who applied earlier come back to "Become a
   * Vendor" and be shown where their application stands instead of an empty
   * form they would fill in twice.
   *
   * Only the applicant's own fields are returned — never another vendor's,
   * and never internal notes.
   */
  async myApplication(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
    if (!user?.email) return null;

    const vendor = await this.prisma.vendor.findFirst({
      where: {
        OR: [{ userId }, { email: { equals: user.email, mode: 'insensitive' } }],
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        businessName: true,
        email: true,
        status: true,
        rejectionReason: true,
        createdAt: true,
      },
    });
    return vendor ?? null;
  }

  async register(dto: RegisterVendorDto, applicantId?: string) {
    const email = dto.email.trim().toLowerCase();
    const gstNumber = normalizeGst(dto.gstNumber);
    const mobile = normalizeMobile(dto.mobile);

    const [emailTaken, gstTaken] = await Promise.all([
      this.prisma.vendor.findFirst({ where: { email: { equals: email, mode: 'insensitive' } }, select: { id: true } }),
      this.prisma.vendor.findUnique({ where: { gstNumber }, select: { id: true } }),
    ]);
    if (emailTaken) throw new ConflictException('A vendor registration already exists with this email address.');
    if (gstTaken) throw new ConflictException('A vendor registration already exists with this GST number.');

    const requestedBrandId = dto.brandId?.trim();
    let requestedBrandIds: string[] = [];
    if (requestedBrandId) {
      const match = await this.prisma.brand.findFirst({
        where: { id: requestedBrandId, active: true },
        select: { id: true },
      });
      if (!match) {
        throw new BadRequestException('The selected car make is not available. Please refresh the page and try again.');
      }
      requestedBrandIds = [match.id];
    }

    let vendor;
    try {
      vendor = await this.prisma.vendor.create({
        data: {
          registrationId: await this.generateRegistrationId(),
          businessName: dto.businessName.trim(),
          contactPerson: dto.contactPerson.trim(),
          address: dto.address.trim(),
          city: dto.city.trim(),
          state: dto.state.trim(),
          pincode: dto.pincode,
          gstNumber,
          mobile,
          email,
          status: 'PENDING',
          termsAcceptedAt: new Date(),
          // Tie the application to the account that sent it, so that coming
          // back to the page finds it whatever address the form carried.
          userId: applicantId ?? null,
          requestedPasswordHash: dto.password ? await bcrypt.hash(dto.password, 12) : null,
          requestedBrandIds,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('A vendor registration already exists with this email address or GST number.');
      }
      throw error;
    }

    await this.audit(undefined, 'vendor.registered', vendor.id, {
      registrationId: vendor.registrationId,
      businessName: vendor.businessName,
      email: vendor.email,
      requestedBrands: requestedBrandIds.length,
    });
    const emailResult = await this.mail.sendRegistrationReceived(vendor);

    return {
      registrationId: vendor.registrationId,
      status: vendor.status,
      message: VENDOR_REGISTRATION_MESSAGE,
      emailSent: emailResult.sent,
    };
  }

  // ── Vendor authentication ────────────────────────────────────────────────

  async login(dto: VendorLoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email }, include: { vendor: true } });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password.');
    }
    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException('This account is not active. Please contact the Master Admin.');
    }
    if (user.role !== 'VENDOR' || !user.vendor) {
      throw new UnauthorizedException('This email is not registered as a vendor account.');
    }
    const vendor = user.vendor;
    if (vendor.status !== 'APPROVED') {
      const reason =
        vendor.status === 'REJECTED'
          ? 'Your vendor registration was not approved. Please contact the Master Admin.'
          : vendor.status === 'UNDER_REVIEW'
            ? 'Your vendor application is under review by our Master Admin team. You can sign in once it is approved.'
            : 'Your vendor application is pending approval. You can sign in once the Master Admin approves it.';
      throw new ForbiddenException(reason);
    }
    return {
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      vendor: {
        id: vendor.id,
        registrationId: vendor.registrationId,
        businessName: vendor.businessName,
        contactPerson: vendor.contactPerson,
      },
      token: this.jwt.sign({ sub: user.id, role: user.role }),
    };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { vendor: { include: { brands: { include: { brand: { select: { id: true, name: true } } } } } } },
    });
    if (!user || user.role !== 'VENDOR' || !user.vendor) throw new UnauthorizedException('Vendor session is not valid.');
    if (user.vendor.status !== 'APPROVED') throw new ForbiddenException('Your vendor account is not active.');
    return {
      user: { id: user.id, email: user.email, name: user.name, phone: user.phone, role: user.role },
      vendor: {
        id: user.vendor.id,
        registrationId: user.vendor.registrationId,
        businessName: user.vendor.businessName,
        contactPerson: user.vendor.contactPerson,
        brands: user.vendor.brands.map((entry) => entry.brand),
      },
    };
  }

  async forgotPassword(dto: VendorForgotPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    const vendor = await this.prisma.vendor.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } });
    if (vendor && vendor.status === 'APPROVED' && vendor.userId) {
      const token = await this.issueToken(vendor.id, vendor.userId, 'RESET');
      await this.mail.sendVendorPasswordReset(vendor, {
        setupPath: token.setupPath,
        expiresInHours: token.expiresInHours,
        requested: true,
      });
      await this.audit(undefined, 'vendor.password.reset_requested', vendor.id, { email });
    }
    return {
      message: 'If an approved vendor account exists for this email address, a password reset link has been sent to it.',
    };
  }

  async validateResetToken(token: string) {
    const record = await this.findValidToken(token);
    if (!record) return { valid: false as const };
    return {
      valid: true as const,
      type: record.type,
      email: record.vendor.email,
      businessName: record.vendor.businessName,
      expiresAt: record.expiresAt,
    };
  }

  async resetPassword(dto: VendorResetPasswordDto) {
    const record = await this.findValidToken(dto.token);
    if (!record) {
      throw new BadRequestException('This password link is invalid or has expired. Request a new link and try again.');
    }
    const passwordHash = await bcrypt.hash(dto.password, 12);
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: record.userId }, data: { passwordHash, status: 'ACTIVE' } }),
      this.prisma.vendorToken.update({ where: { id: record.id }, data: { usedAt: now } }),
      this.prisma.vendorToken.updateMany({
        where: { vendorId: record.vendorId, usedAt: null, id: { not: record.id } },
        data: { usedAt: now },
      }),
    ]);
    await this.audit(undefined, 'vendor.password.set', record.vendorId, { type: record.type });
    return { message: 'Password updated successfully. You can now sign in to your vendor dashboard.' };
  }

  // ── Vendor portal: own profile & password ────────────────────────────────

  async portalProfile(userId: string) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { userId },
      include: { brands: { include: { brand: { select: { id: true, name: true } } } } },
    });
    if (!vendor) throw new ForbiddenException('Vendor account not found.');
    if (vendor.status !== 'APPROVED') throw new ForbiddenException('Your vendor account is not active.');
    const {
      requestedPasswordHash: _password,
      internalRemarks: _internal,
      infoRequestNote: _info,
      infoRequestedAt: _infoAt,
      ...safe
    } = vendor;
    return { ...safe, brands: vendor.brands.map((entry) => entry.brand) };
  }

  async portalUpdateProfile(userId: string, dto: VendorUpdateProfileDto) {
    const vendor = await this.prisma.vendor.findUnique({ where: { userId } });
    if (!vendor) throw new ForbiddenException('Vendor account not found.');
    if (vendor.status !== 'APPROVED') throw new ForbiddenException('Your vendor account is not active.');
    await this.prisma.$transaction(async (tx) => {
      await tx.vendor.update({
        where: { id: vendor.id },
        data: {
          ...(dto.businessName !== undefined && { businessName: dto.businessName }),
          ...(dto.contactPerson !== undefined && { contactPerson: dto.contactPerson }),
          ...(dto.address !== undefined && { address: dto.address }),
          ...(dto.city !== undefined && { city: dto.city }),
          ...(dto.state !== undefined && { state: dto.state }),
          ...(dto.pincode !== undefined && { pincode: dto.pincode }),
          ...(dto.mobile !== undefined && { mobile: dto.mobile }),
        },
      });
      if (dto.contactPerson !== undefined || dto.mobile !== undefined) {
        await tx.user.update({
          where: { id: userId },
          data: {
            ...(dto.contactPerson !== undefined && { name: dto.contactPerson }),
            ...(dto.mobile !== undefined && { phone: dto.mobile }),
          },
        });
      }
      await tx.auditLog.create({
        data: {
          userId,
          action: 'vendor.profile.updated',
          entity: 'Vendor',
          entityId: vendor.id,
          metadata: { fields: Object.keys(dto) },
        },
      });
    });
    return this.portalProfile(userId);
  }

  async portalChangePassword(userId: string, dto: VendorChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, include: { vendor: { select: { id: true } } } });
    if (!user || user.role !== 'VENDOR' || !user.vendor) throw new UnauthorizedException('Vendor session is not valid.');
    if (!(await bcrypt.compare(dto.currentPassword, user.passwordHash))) {
      throw new BadRequestException('Current password is incorrect.');
    }
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('New password must be different from the current password.');
    }
    const passwordHash = await bcrypt.hash(dto.newPassword, 12);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
      this.prisma.vendorToken.updateMany({ where: { userId, usedAt: null }, data: { usedAt: new Date() } }),
      this.prisma.auditLog.create({
        data: { userId, action: 'vendor.password.changed', entity: 'Vendor', entityId: user.vendor.id, metadata: {} },
      }),
    ]);
    return { message: 'Password changed successfully.' };
  }

  // ── Master Admin: vendor management ──────────────────────────────────────

  async adminList(status?: string, search?: string) {
    const where: Prisma.VendorWhereInput = {};
    if (status && VENDOR_STATUSES.includes(status as VendorStatus)) where.status = status as VendorStatus;
    const q = search?.trim();
    if (q) {
      where.OR = [
        { businessName: { contains: q, mode: 'insensitive' } },
        { contactPerson: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { gstNumber: { contains: q, mode: 'insensitive' } },
        { mobile: { contains: q } },
        { registrationId: { contains: q, mode: 'insensitive' } },
        { city: { contains: q, mode: 'insensitive' } },
      ];
    }
    const [vendors, grouped, pendingVehicles] = await Promise.all([
      this.prisma.vendor.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 500,
        include: {
          brands: { include: { brand: { select: { id: true, name: true } } } },
          _count: { select: { vehicles: true } },
        },
      }),
      this.prisma.vendor.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.vehicle.count({
        where: { vendorId: { not: null }, vendorApprovalStatus: { in: ['PENDING', 'UNDER_REVIEW'] } },
      }),
    ]);
    const counts: Record<string, number> = { PENDING: 0, UNDER_REVIEW: 0, APPROVED: 0, REJECTED: 0, total: 0 };
    for (const row of grouped) {
      counts[row.status] = row._count._all;
      counts.total += row._count._all;
    }
    const requestedIds = [...new Set(vendors.flatMap((vendor) => vendor.requestedBrandIds))];
    const requestedRows = requestedIds.length
      ? await this.prisma.brand.findMany({ where: { id: { in: requestedIds } }, select: { id: true, name: true } })
      : [];
    const nameById = new Map(requestedRows.map((brand) => [brand.id, brand.name]));
    const safeVendors = vendors.map((vendor) => {
      const { requestedPasswordHash: _pw, ...rest } = vendor;
      return {
        ...rest,
        requestedBrands: vendor.requestedBrandIds.map((brandId) => ({
          id: brandId,
          name: nameById.get(brandId) ?? 'Unavailable make',
        })),
      };
    });
    return { vendors: safeVendors, counts, pendingVehicles };
  }

  async adminDetail(id: string) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, name: true, role: true, status: true, createdAt: true } },
        brands: { include: { brand: { select: { id: true, name: true, slug: true, active: true } } } },
        vehicles: {
          orderBy: { createdAt: 'desc' },
          include: {
            brand: { select: { id: true, name: true } },
            model: { select: { id: true, name: true } },
            images: { orderBy: [{ isPrimary: 'desc' }, { order: 'asc' }], take: 1, select: { url: true } },
          },
        },
      },
    });
    if (!vendor) throw new NotFoundException('Vendor not found.');
    const counts = { total: vendor.vehicles.length, approved: 0, pending: 0, rejected: 0, requiresCorrection: 0 };
    for (const vehicle of vendor.vehicles) {
      if (vehicle.vendorApprovalStatus === 'APPROVED') counts.approved += 1;
      else if (vehicle.vendorApprovalStatus === 'REJECTED') counts.rejected += 1;
      else if (vehicle.vendorApprovalStatus === 'REQUIRES_CORRECTION') counts.requiresCorrection += 1;
      else counts.pending += 1;
    }
    const requestedRows = vendor.requestedBrandIds.length
      ? await this.prisma.brand.findMany({
          where: { id: { in: vendor.requestedBrandIds } },
          select: { id: true, name: true, active: true },
        })
      : [];
    const requestedById = new Map(requestedRows.map((brand) => [brand.id, brand]));
    const requestedBrands = vendor.requestedBrandIds
      .map((brandId) => requestedById.get(brandId))
      .filter((brand): brand is { id: string; name: string; active: boolean } => !!brand);
    const { requestedPasswordHash: _hidden, requestedBrandIds: _requestedIds, ...safe } = vendor;
    return { ...safe, requestedBrands, vehicleCounts: counts };
  }

  async adminSetStatus(id: string, status: 'PENDING' | 'UNDER_REVIEW', actorId: string) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id } });
    if (!vendor) throw new NotFoundException('Vendor not found.');
    if (vendor.status === 'APPROVED' || vendor.status === 'REJECTED') {
      throw new BadRequestException('This vendor already has a final decision and cannot be moved back to review.');
    }
    const updated = await this.prisma.vendor.update({
      where: { id },
      data: { status, reviewedById: actorId },
      select: vendorPublicSelect,
    });
    await this.audit(actorId, 'vendor.status.updated', id, { status });
    return updated;
  }

  async adminRemarks(id: string, internalRemarks: string, actorId: string) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id }, select: { id: true } });
    if (!vendor) throw new NotFoundException('Vendor not found.');
    const updated = await this.prisma.vendor.update({
      where: { id },
      data: { internalRemarks: internalRemarks.trim() || null },
      select: { id: true, internalRemarks: true, updatedAt: true },
    });
    await this.audit(actorId, 'vendor.remarks.updated', id, {});
    return updated;
  }

  async adminRequestInfo(id: string, note: string, actorId: string) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id } });
    if (!vendor) throw new NotFoundException('Vendor not found.');
    if (vendor.status === 'APPROVED' || vendor.status === 'REJECTED') {
      throw new BadRequestException('Additional information can only be requested while a vendor is pending review.');
    }
    const updated = await this.prisma.vendor.update({
      where: { id },
      data: { infoRequestNote: note.trim(), infoRequestedAt: new Date(), status: 'UNDER_REVIEW', reviewedById: actorId },
      select: { ...vendorPublicSelect, status: true, infoRequestNote: true, infoRequestedAt: true },
    });
    const mailResult = await this.mail.sendVendorInfoRequest(vendor, note.trim());
    await this.audit(actorId, 'vendor.info_requested', id, { note: note.trim(), emailSent: mailResult.sent });
    return { ...updated, emailSent: mailResult.sent, emailSkipped: !!mailResult.skipped };
  }

  async adminAssignBrands(id: string, brandIds: string[], actorId: string) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id }, select: { id: true } });
    if (!vendor) throw new NotFoundException('Vendor not found.');
    const unique = [...new Set(brandIds)];
    const brands = unique.length
      ? await this.prisma.brand.findMany({ where: { id: { in: unique } }, select: { id: true, name: true } })
      : [];
    if (brands.length !== unique.length) throw new BadRequestException('One or more selected brands were not found.');
    await this.prisma.$transaction([
      this.prisma.vendorBrand.deleteMany({ where: { vendorId: id } }),
      ...(unique.length
        ? [this.prisma.vendorBrand.createMany({ data: unique.map((brandId) => ({ vendorId: id, brandId })), skipDuplicates: true })]
        : []),
    ]);
    await this.audit(actorId, 'vendor.brands.updated', id, { brands: brands.map((brand) => brand.name) });
    return { vendorId: id, brands: brands.map((brand) => ({ id: brand.id, name: brand.name })) };
  }

  async adminApprove(id: string, dto: ApproveVendorDto, actorId: string) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id } });
    if (!vendor) throw new NotFoundException('Vendor not found.');
    if (vendor.status === 'APPROVED') throw new ConflictException('This vendor is already approved.');

    const brandIds = [...new Set(dto.brandIds)];
    const brands = await this.prisma.brand.findMany({
      where: { id: { in: brandIds }, active: true },
      select: { id: true, name: true },
    });
    if (brands.length !== brandIds.length) {
      throw new BadRequestException('Select active brands to enable for this vendor before approving.');
    }

    const generatedPassword = !vendor.requestedPasswordHash;
    const tempPassword = generatedPassword ? generateTempPassword() : null;
    const passwordHash = vendor.requestedPasswordHash ?? (await bcrypt.hash(tempPassword!, 12));

    const existingUser = await this.prisma.user.findUnique({
      where: { email: vendor.email },
      include: { vendor: { select: { id: true } } },
    });
    if (existingUser) {
      if (existingUser.role !== 'CUSTOMER' && existingUser.role !== 'VENDOR') {
        throw new ConflictException('A staff account already uses this email address. Update the vendor email before approving.');
      }
      if (existingUser.role === 'VENDOR' && existingUser.vendor && existingUser.vendor.id !== vendor.id) {
        throw new ConflictException('This email address is already linked to another vendor account.');
      }
    }

    const rawToken = randomBytes(32).toString('hex');
    const setupPath = `/vendor/reset-password?token=${rawToken}&type=setup`;
    const expiresAt = new Date(Date.now() + TOKEN_TTL_HOURS.SETUP * 3600 * 1000);

    const result = await this.prisma.$transaction(async (tx) => {
      const user = existingUser
        ? await tx.user.update({
            where: { id: existingUser.id },
            data: {
              role: 'VENDOR',
              name: vendor.contactPerson,
              phone: vendor.mobile,
              passwordHash,
              status: 'ACTIVE',
            },
            select: { id: true },
          })
        : await tx.user.create({
            data: {
              email: vendor.email,
              name: vendor.contactPerson,
              phone: vendor.mobile,
              passwordHash,
              role: 'VENDOR',
              status: 'ACTIVE',
            },
            select: { id: true },
          });

      await tx.vendor.update({
        where: { id },
        data: {
          status: 'APPROVED',
          userId: user.id,
          reviewedById: actorId,
          reviewedAt: new Date(),
          rejectionReason: null,
          infoRequestNote: null,
          infoRequestedAt: null,
          requestedPasswordHash: null,
        },
      });
      await tx.vendorBrand.deleteMany({ where: { vendorId: id } });
      await tx.vendorBrand.createMany({
        data: brandIds.map((brandId) => ({ vendorId: id, brandId })),
        skipDuplicates: true,
      });
      await tx.vendorToken.updateMany({ where: { vendorId: id, usedAt: null }, data: { usedAt: new Date() } });
      await tx.vendorToken.create({
        data: { vendorId: id, userId: user.id, type: 'SETUP', tokenHash: hashToken(rawToken), expiresAt },
      });
      await tx.auditLog.create({
        data: {
          userId: actorId,
          action: 'vendor.approved',
          entity: 'Vendor',
          entityId: id,
          metadata: {
            brands: brands.map((brand) => brand.name),
            generatedPassword,
            note: dto.note?.trim() || null,
          },
        },
      });
      return user;
    });

    const mailResult = await this.mail.sendVendorApproved(vendor, {
      email: vendor.email,
      tempPassword,
      setupPath,
    });

    return {
      id: vendor.id,
      status: 'APPROVED',
      userId: result.id,
      tempPassword,
      setupPath,
      setupUrl: this.mail.portalPath(setupPath),
      emailSent: mailResult.sent,
      emailSkipped: !!mailResult.skipped,
      emailError: mailResult.error ?? null,
      message: mailResult.sent
        ? 'Vendor approved. Vendor Admin account created and login details sent.'
        : 'Vendor approved. Vendor Admin account created. The login details did not reach the vendor — share the setup link with them.',
    };
  }

  async adminReject(id: string, dto: RejectVendorDto, actorId: string) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id } });
    if (!vendor) throw new NotFoundException('Vendor not found.');
    if (vendor.status === 'APPROVED') throw new BadRequestException('Approved vendors cannot be rejected.');
    if (vendor.status === 'REJECTED') throw new BadRequestException('This vendor registration is already rejected.');
    const reason = dto.reason.trim();
    await this.prisma.vendor.update({
      where: { id },
      data: { status: 'REJECTED', rejectionReason: reason, reviewedById: actorId, reviewedAt: new Date() },
    });
    await this.audit(actorId, 'vendor.rejected', id, { reason });
    const mailResult = await this.mail.sendVendorRejected(vendor, reason);
    return {
      id,
      status: 'REJECTED',
      rejectionReason: reason,
      emailSent: mailResult.sent,
      emailSkipped: !!mailResult.skipped,
      emailError: mailResult.error ?? null,
      message: 'Vendor registration rejected and the vendor has been notified.',
    };
  }

  async adminResetPassword(id: string, actorId: string) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id } });
    if (!vendor) throw new NotFoundException('Vendor not found.');
    if (vendor.status !== 'APPROVED' || !vendor.userId) {
      throw new BadRequestException('Only approved vendors with an active account can have their password reset.');
    }
    const tempPassword = generateTempPassword();
    const passwordHash = await bcrypt.hash(tempPassword, 12);
    const rawToken = randomBytes(32).toString('hex');
    const setupPath = `/vendor/reset-password?token=${rawToken}&type=reset`;
    const expiresAt = new Date(Date.now() + TOKEN_TTL_HOURS.RESET * 3600 * 1000);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: vendor.userId }, data: { passwordHash, status: 'ACTIVE' } }),
      this.prisma.vendorToken.updateMany({ where: { vendorId: id, usedAt: null }, data: { usedAt: new Date() } }),
      this.prisma.vendorToken.create({
        data: { vendorId: id, userId: vendor.userId, type: 'RESET', tokenHash: hashToken(rawToken), expiresAt },
      }),
    ]);
    await this.audit(actorId, 'vendor.password.reset_by_admin', id, {});
    const mailResult = await this.mail.sendVendorPasswordReset(vendor, {
      tempPassword,
      setupPath,
      expiresInHours: TOKEN_TTL_HOURS.RESET,
      requested: false,
    });
    return {
      tempPassword,
      setupPath,
      setupUrl: this.mail.portalPath(setupPath),
      emailSent: mailResult.sent,
      emailSkipped: !!mailResult.skipped,
      emailError: mailResult.error ?? null,
      message: 'A new temporary password was generated and emailed to the vendor.',
    };
  }
}
