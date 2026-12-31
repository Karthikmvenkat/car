import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, VendorVehicleStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { compactRegistration, maxVehicleYear } from './vendor.constants';
import { validateVendorVehicle } from './vendor-vehicle-rules';
import { AdminVendorVehicleUpdateDto } from './dto/vendor.dto';
import { VendorMailService } from './vendor-mail.service';

const STATUSES: VendorVehicleStatus[] = ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'REQUIRES_CORRECTION'];

const listInclude = {
  vendor: { select: { id: true, registrationId: true, businessName: true, contactPerson: true, email: true } },
  brand: { select: { id: true, name: true } },
  model: { select: { id: true, name: true } },
  images: { orderBy: [{ isPrimary: 'desc' as const }, { order: 'asc' as const }], take: 1, select: { url: true } },
};

@Injectable()
export class VendorVerificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: VendorMailService,
  ) {}

  private async audit(actorId: string, action: string, entityId: string, metadata: Record<string, unknown>) {
    try {
      await this.prisma.auditLog.create({
        data: { userId: actorId, action, entity: 'Vehicle', entityId, metadata: metadata as Prisma.InputJsonValue },
      });
    } catch {
      // best-effort audit
    }
  }

  private async requireVehicle(id: string) {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id, vendorId: { not: null } },
      include: {
        vendor: true,
        brand: true,
        model: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { order: 'asc' }] },
        features: true,
        colours: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!vehicle || !vehicle.vendor) throw new NotFoundException('Vendor vehicle not found.');
    return { ...vehicle, vendor: vehicle.vendor };
  }

  async list(status?: string, search?: string) {
    const where: Prisma.VehicleWhereInput = { vendorId: { not: null } };
    if (status && STATUSES.includes(status as VendorVehicleStatus)) {
      where.vendorApprovalStatus = status as VendorVehicleStatus;
    }
    const q = search?.trim();
    if (q) {
      where.OR = [
        { variant: { contains: q, mode: 'insensitive' } },
        { registrationNumber: { contains: q, mode: 'insensitive' } },
        { slug: { contains: q, mode: 'insensitive' } },
        { brand: { name: { contains: q, mode: 'insensitive' } } },
        { model: { name: { contains: q, mode: 'insensitive' } } },
        { vendor: { businessName: { contains: q, mode: 'insensitive' } } },
      ];
    }
    const [vehicles, grouped] = await Promise.all([
      this.prisma.vehicle.findMany({
        where,
        orderBy: [{ vendorSubmittedAt: 'desc' }, { createdAt: 'desc' }],
        take: 500,
        include: listInclude,
      }),
      this.prisma.vehicle.groupBy({
        by: ['vendorApprovalStatus'],
        where: { vendorId: { not: null } },
        _count: { _all: true },
      }),
    ]);
    const counts: Record<string, number> = {
      total: 0, PENDING: 0, UNDER_REVIEW: 0, APPROVED: 0, REJECTED: 0, REQUIRES_CORRECTION: 0,
    };
    for (const row of grouped) {
      const key = row.vendorApprovalStatus ?? 'PENDING';
      counts[key] = (counts[key] ?? 0) + row._count._all;
      counts.total += row._count._all;
    }
    return { vehicles, counts };
  }

  async detail(id: string) {
    const vehicle = await this.requireVehicle(id);
    return {
      id: vehicle.id,
      slug: vehicle.slug,
      variant: vehicle.variant,
      year: vehicle.year,
      registrationNumber: vehicle.registrationNumber,
      seatingCapacity: vehicle.seatingCapacity,
      fuelType: vehicle.fuelType,
      transmission: vehicle.transmission,
      category: vehicle.bodyStyle,
      colour: vehicle.exteriorColor,
      price: vehicle.price,
      currency: vehicle.currency,
      description: vehicle.description,
      vendorApprovalStatus: vehicle.vendorApprovalStatus,
      vendorReviewNote: vehicle.vendorReviewNote,
      vendorSubmittedAt: vehicle.vendorSubmittedAt,
      vendorAvailable: vehicle.vendorAvailable,
      publicationStatus: vehicle.publicationStatus,
      status: vehicle.status,
      publishedAt: vehicle.publishedAt,
      createdAt: vehicle.createdAt,
      updatedAt: vehicle.updatedAt,
      brand: vehicle.brand,
      model: vehicle.model,
      images: vehicle.images,
      features: vehicle.features,
      vendor: {
        id: vehicle.vendor.id,
        registrationId: vehicle.vendor.registrationId,
        businessName: vehicle.vendor.businessName,
        contactPerson: vehicle.vendor.contactPerson,
        email: vehicle.vendor.email,
        mobile: vehicle.vendor.mobile,
        gstNumber: vehicle.vendor.gstNumber,
        city: vehicle.vendor.city,
        state: vehicle.vendor.state,
        status: vehicle.vendor.status,
      },
    };
  }

  async markUnderReview(id: string, actorId: string) {
    const vehicle = await this.requireVehicle(id);
    if (vehicle.vendorApprovalStatus !== 'PENDING' && vehicle.vendorApprovalStatus !== 'UNDER_REVIEW') {
      throw new BadRequestException('Only pending vehicles can be moved to Under Review.');
    }
    await this.prisma.vehicle.update({ where: { id }, data: { vendorApprovalStatus: 'UNDER_REVIEW' } });
    await this.audit(actorId, 'vendor.vehicle.under_review', id, {});
    return this.detail(id);
  }

  /**
   * The Master Admin taking a car down can leave a vendor with nothing
   * showing, so the same reminder is sent as when a vendor clears their own
   * stock. It must never break the review it follows.
   */
  private async notifyVendorIfStockEmpty(vendorId: string | null | undefined) {
    if (!vendorId) return;
    try {
      const remaining = await this.prisma.vehicle.count({
        where: { vendorId, vendorApprovalStatus: 'APPROVED', vendorAvailable: true },
      });
      if (remaining > 0) return;
      const vendor = await this.prisma.vendor.findUnique({ where: { id: vendorId } });
      if (!vendor) return;
      const pending = await this.prisma.notification.findFirst({
        where: { userId: vendor.userId ?? undefined, type: 'vendor.stock.empty', read: false },
      });
      if (pending) return;
      await this.prisma.notification.create({
        data: {
          userId: vendor.userId ?? null,
          type: 'vendor.stock.empty',
          title: 'Your stock list is empty',
          message: 'No cars of yours are live on PrimeDrive4U. Add your stock, or update an existing car, so buyers can find you.',
          metadata: { vendorId },
        },
      });
      await this.mail.sendStockEmpty(vendor);
    } catch {
      // A reminder must never break a review decision.
    }
  }

  async approve(id: string, actorId: string, note?: string) {
    const vehicle = await this.requireVehicle(id);
    if (vehicle.vendorApprovalStatus === 'APPROVED') {
      throw new BadRequestException('This vehicle is already approved.');
    }
    const publish = vehicle.vendorAvailable !== false;
    const now = new Date();
    await this.prisma.vehicle.update({
      where: { id },
      data: {
        vendorApprovalStatus: 'APPROVED',
        vendorReviewNote: note?.trim() || null,
        publicationStatus: publish ? 'PUBLISHED' : 'UNPUBLISHED',
        status: publish ? 'AVAILABLE' : 'DRAFT',
        assetStatus: publish ? 'PUBLISHED' : 'APPROVED',
        configuratorPublishedAt: publish ? now : null,
        publishedAt: publish ? vehicle.publishedAt ?? now : vehicle.publishedAt,
      },
    });
    await this.audit(actorId, 'vendor.vehicle.approved', id, { published: publish, note: note?.trim() || null });
    const mailResult = await this.mail.sendVehicleApproved(vehicle.vendor, {
      id: vehicle.id,
      slug: vehicle.slug,
      year: vehicle.year,
      variant: vehicle.variant,
      registrationNumber: vehicle.registrationNumber,
    });
    return {
      ...(await this.detail(id)),
      emailSent: mailResult.sent,
      emailSkipped: !!mailResult.skipped,
      emailError: mailResult.error ?? null,
      message: publish
        ? 'Vehicle approved and published on the customer website.'
        : 'Vehicle approved. It stays off the customer website until it is marked available.',
    };
  }

  async reject(id: string, actorId: string, reason: string) {
    const vehicle = await this.requireVehicle(id);
    const note = reason.trim();
    await this.prisma.vehicle.update({
      where: { id },
      data: {
        vendorApprovalStatus: 'REJECTED',
        vendorReviewNote: note,
        publicationStatus: 'UNPUBLISHED',
        status: 'DRAFT',
        assetStatus: 'DRAFT',
        configuratorPublishedAt: null,
      },
    });
    await this.audit(actorId, 'vendor.vehicle.rejected', id, { reason: note });
    // Taking this car down may have left the vendor with nothing live.
    await this.notifyVendorIfStockEmpty(vehicle.vendorId);
    const mailResult = await this.mail.sendVehicleRejected(vehicle.vendor, {
      id: vehicle.id,
      slug: vehicle.slug,
      year: vehicle.year,
      variant: vehicle.variant,
      registrationNumber: vehicle.registrationNumber,
    }, note);
    return {
      ...(await this.detail(id)),
      emailSent: mailResult.sent,
      emailSkipped: !!mailResult.skipped,
      emailError: mailResult.error ?? null,
      message: 'Vehicle rejected and the vendor has been notified.',
    };
  }

  async requestCorrection(id: string, actorId: string, note: string) {
    const vehicle = await this.requireVehicle(id);
    if (vehicle.vendorApprovalStatus === 'APPROVED') {
      throw new BadRequestException('Approved vehicles cannot be sent for correction. Reject the vehicle first.');
    }
    const message = note.trim();
    await this.prisma.vehicle.update({
      where: { id },
      data: {
        vendorApprovalStatus: 'REQUIRES_CORRECTION',
        vendorReviewNote: message,
        publicationStatus: 'UNPUBLISHED',
        status: 'DRAFT',
      },
    });
    await this.audit(actorId, 'vendor.vehicle.correction_requested', id, { note: message });
    const mailResult = await this.mail.sendVehicleCorrectionRequested(vehicle.vendor, {
      id: vehicle.id,
      slug: vehicle.slug,
      year: vehicle.year,
      variant: vehicle.variant,
      registrationNumber: vehicle.registrationNumber,
    }, message);
    return {
      ...(await this.detail(id)),
      emailSent: mailResult.sent,
      emailSkipped: !!mailResult.skipped,
      emailError: mailResult.error ?? null,
      message: 'Correction request sent to the vendor.',
    };
  }

  async update(id: string, dto: AdminVendorVehicleUpdateDto, actorId: string) {
    const vehicle = await this.requireVehicle(id);
    const regRows = await this.prisma.vehicle.findMany({
      where: { registrationNumber: { not: null } },
      select: { id: true, registrationNumber: true },
    });
    const registeredNumbers = new Map<string, string>();
    for (const row of regRows) {
      if (row.registrationNumber) registeredNumbers.set(compactRegistration(row.registrationNumber), row.id);
    }
    const { errors, value } = validateVendorVehicle(
      {
        make: vehicle.brand.name,
        model: vehicle.model.name,
        variant: dto.variant ?? vehicle.variant ?? '',
        year: dto.year ?? vehicle.year,
        registrationNumber: dto.registrationNumber ?? vehicle.registrationNumber ?? '',
        fuelType: dto.fuelType ?? vehicle.fuelType,
        transmission: dto.transmission ?? vehicle.transmission,
        category: dto.category ?? vehicle.bodyStyle,
        seatingCapacity: dto.seatingCapacity ?? vehicle.seatingCapacity ?? '',
        colour: dto.colour ?? vehicle.exteriorColor,
        price: dto.price ?? vehicle.price,
        description: dto.description ?? vehicle.description ?? '',
        availability: dto.availability ?? vehicle.vendorAvailable,
      },
      {
        brands: [{ id: vehicle.brand.id, name: vehicle.brand.name, slug: vehicle.brand.slug, models: [{ id: vehicle.model.id, name: vehicle.model.name }] }],
        registeredNumbers,
        excludeVehicleId: id,
        maxYear: maxVehicleYear(),
      },
    );
    if (!value) throw new BadRequestException(errors.join(' '));

    await this.prisma.$transaction(async (tx) => {
      await tx.vehicle.update({
        where: { id },
        data: {
          variant: value.variant,
          year: value.year,
          registrationNumber: value.registrationNumber,
          fuelType: value.fuelType,
          transmission: value.transmission,
          bodyStyle: value.category,
          seatingCapacity: value.seatingCapacity,
          exteriorColor: value.colour,
          price: value.price,
          description: value.description,
          vendorAvailable: value.availability,
        },
      });
      const colourCount = await tx.vehicleColour.count({ where: { vehicleId: id, name: value.colour } });
      if (!colourCount) {
        await tx.vehicleColour.deleteMany({ where: { vehicleId: id } });
        await tx.vehicleColour.create({
          data: { vehicleId: id, name: value.colour, previewHex: '#9CA3AF', finish: 'metallic', sortOrder: 0 },
        });
      }
    });
    await this.audit(actorId, 'vendor.vehicle.edited_by_admin', id, { fields: Object.keys(dto) });
    return this.detail(id);
  }
}
