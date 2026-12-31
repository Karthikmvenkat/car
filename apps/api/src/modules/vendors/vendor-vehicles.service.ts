import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { StorageService } from '../configurator/storage/storage.service';
import { sniffImage } from '../configurator/security/file-sniff';
import { buildRenderingParameters } from '../configurator/colours/colour-presets';
import {
  VENDOR_VEHICLE_OPTIONS,
  compactRegistration,
  maxVehicleYear,
} from './vendor.constants';
import {
  NormalizedVehicle,
  VehicleRuleInput,
  VendorBrandOption,
  validateVendorVehicle,
} from './vendor-vehicle-rules';
import { buildVendorVehicleTemplate, parseVendorWorkbook } from './vendor-excel';
import { CreateVendorVehicleDto, UpdateVendorVehicleDto } from './dto/vendor.dto';
import { VendorMailService } from './vendor-mail.service';

export type VendorPortalVehicle = Awaited<ReturnType<VendorVehiclesService['getVehicle']>>;

const vendorSlugify = (text: string) =>
  text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

const MAX_VEHICLE_IMAGES = 8;

@Injectable()
export class VendorVehiclesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly mail: VendorMailService,
  ) {}

  // ── Vendor resolution ────────────────────────────────────────────────────

  async requireVendor(userId: string) {
    const vendor = await this.prisma.vendor.findUnique({ where: { userId } });
    if (!vendor) throw new ForbiddenException('Vendor account not found.');
    if (vendor.status !== 'APPROVED') throw new ForbiddenException('Your vendor account is not active.');
    return vendor;
  }

  async brandsForVendor(vendorId: string): Promise<VendorBrandOption[]> {
    const rows = await this.prisma.vendorBrand.findMany({
      where: { vendorId, brand: { active: true } },
      include: {
        brand: {
          select: {
            id: true, name: true, slug: true,
            models: { select: { id: true, name: true }, orderBy: { name: 'asc' } },
          },
        },
      },
    });
    return rows
      .map((row) => row.brand)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  private async registrationMap(): Promise<Map<string, string>> {
    const rows = await this.prisma.vehicle.findMany({
      where: { registrationNumber: { not: null } },
      select: { id: true, registrationNumber: true },
    });
    const map = new Map<string, string>();
    for (const row of rows) {
      if (row.registrationNumber) map.set(compactRegistration(row.registrationNumber), row.id);
    }
    return map;
  }

  private async uniqueSlug(base: string): Promise<string> {
    const root = vendorSlugify(base) || 'vehicle';
    for (let i = 1; i <= 60; i++) {
      const candidate = i === 1 ? root : `${root}-${i}`;
      const exists = await this.prisma.vehicle.findUnique({ where: { slug: candidate }, select: { id: true } });
      if (!exists) return candidate;
    }
    return `${root}-${Date.now().toString(36)}`;
  }

  private async audit(actorId: string | undefined, action: string, entityId: string, metadata: Record<string, unknown>) {
    try {
      await this.prisma.auditLog.create({
        data: { userId: actorId ?? null, action, entity: 'Vehicle', entityId, metadata: metadata as Prisma.InputJsonValue },
      });
    } catch {
      // best-effort audit
    }
  }

  // ── Portal: brands & options ─────────────────────────────────────────────

  async portalMeta(userId: string) {
    const vendor = await this.requireVendor(userId);
    const brands = await this.brandsForVendor(vendor.id);
    return { brands, options: VENDOR_VEHICLE_OPTIONS, maxYear: maxVehicleYear() };
  }

  // ── Portal: vehicles ─────────────────────────────────────────────────────

  async listVehicles(userId: string) {
    const vendor = await this.requireVendor(userId);
    const vehicles = await this.prisma.vehicle.findMany({
      where: { vendorId: vendor.id },
      orderBy: { createdAt: 'desc' },
      include: {
        brand: { select: { id: true, name: true } },
        model: { select: { id: true, name: true } },
        images: { orderBy: [{ isPrimary: 'desc' }, { order: 'asc' }], select: { id: true, url: true, isPrimary: true, order: true } },
      },
    });
    const counts = { total: vehicles.length, approved: 0, pending: 0, rejected: 0, requiresCorrection: 0 };
    for (const vehicle of vehicles) {
      if (vehicle.vendorApprovalStatus === 'APPROVED') counts.approved += 1;
      else if (vehicle.vendorApprovalStatus === 'REJECTED') counts.rejected += 1;
      else if (vehicle.vendorApprovalStatus === 'REQUIRES_CORRECTION') counts.requiresCorrection += 1;
      else counts.pending += 1;
    }
    return { vehicles, counts };
  }

  async getVehicle(userId: string, id: string) {
    const vendor = await this.requireVendor(userId);
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id, vendorId: vendor.id },
      include: {
        brand: { select: { id: true, name: true } },
        model: { select: { id: true, name: true } },
        images: { orderBy: [{ isPrimary: 'desc' }, { order: 'asc' }] },
      },
    });
    if (!vehicle) throw new NotFoundException('Vehicle not found.');
    return vehicle;
  }

  /**
   * Colour rows for a new vendor car, in the shape the rest of the site
   * expects. A colour's photograph lives in renderingParameters.imageUrl —
   * the same place the Master Admin's Add Vehicle puts it — because that is
   * where the configurator and the publish check look for it. A colour row
   * written any other way shows as a bare swatch with no picture.
   *
   * The vendor's own colour comes first so the listing opens on the car they
   * actually have. With no manufacturer colours we keep the old grey
   * placeholder, so a hand-typed listing behaves as it always did.
   */
  private static colourRows(
    chosen: string,
    found: { name: string; previewHex: string; finish?: string; imageUrl?: string }[],
  ) {
    const rows = found
      .filter((colour) => colour.name?.trim())
      .slice(0, 24)
      .map((colour) => {
        const finish = colour.finish ?? 'metallic';
        return {
          name: colour.name.trim(),
          previewHex: colour.previewHex.toLowerCase(),
          finish,
          renderingParameters: {
            ...buildRenderingParameters(colour.previewHex, finish),
            finish,
            ...(colour.imageUrl ? { imageUrl: colour.imageUrl } : {}),
          } as unknown as Prisma.InputJsonValue,
        };
      });

    if (!rows.length) {
      return [{ name: chosen, previewHex: '#9CA3AF', finish: 'metallic', sortOrder: 0 }];
    }

    // Put the vendor's colour first; if the lookup did not list it, add it.
    const wanted = chosen.trim().toLowerCase();
    const mine = rows.findIndex((row) => row.name.toLowerCase() === wanted);
    const ordered = mine >= 0 ? [rows[mine], ...rows.filter((_, i) => i !== mine)] : rows;
    return ordered.map((row, index) => ({ ...row, sortOrder: index }));
  }

  /**
   * What the portal's auto-fill found. Every field is optional: a listing
   * typed in by hand is still a valid listing, so nothing here may be
   * required, and nothing here is trusted to decide whether a car publishes.
   */
  private async createVehicleRecord(
    vendorId: string,
    value: NormalizedVehicle,
    imageUrls: string[],
    auto: {
      specifications?: Record<string, string>;
      features?: string[];
      colours?: { name: string; previewHex: string; finish?: string; imageUrl?: string }[];
    } = {},
    entryMethod: 'MANUAL' | 'SPREADSHEET' = 'MANUAL',
  ) {
    const slug = await this.uniqueSlug(`${value.brandName} ${value.modelName} ${value.year} ${value.variant}`);
    return this.prisma.vehicle.create({
      data: {
        slug,
        brandId: value.brandId,
        modelId: value.modelId,
        variant: value.variant,
        year: value.year,
        condition: 'NEW',
        price: value.price,
        currency: 'INR',
        priceVerified: false,
        mileage: 0,
        fuelType: value.fuelType,
        transmission: value.transmission,
        bodyStyle: value.category,
        exteriorColor: value.colour,
        description: value.description,
        status: 'DRAFT',
        publicationStatus: 'UNPUBLISHED',
        assetStatus: 'DRAFT',
        vendorId,
        entryMethod,
        vendorApprovalStatus: 'PENDING',
        vendorSubmittedAt: new Date(),
        vendorAvailable: value.availability,
        registrationNumber: value.registrationNumber,
        seatingCapacity: value.seatingCapacity,
        ...(auto.specifications && Object.keys(auto.specifications).length
          ? { specifications: auto.specifications }
          : {}),
        ...(auto.features?.length
          ? { features: { create: auto.features.map((name) => ({ name })) } }
          : {}),
        // Manufacturer colours when the lookup found them, each with its photo
        // in renderingParameters — the one place the rest of the site looks for
        // a colour photograph. The vendor's own colour sorts first. When the
        // lookup found nothing we fall back to the old grey placeholder, which
        // is what keeps the admin publish guard satisfied.
        colours: { create: VendorVehiclesService.colourRows(value.colour, auto.colours ?? []) },
        ...(imageUrls.length
          ? {
              images: {
                create: imageUrls.map((url, index) => ({
                  url,
                  alt: `${value.year} ${value.brandName} ${value.modelName}`,
                  order: index,
                  isPrimary: index === 0,
                })),
              },
            }
          : {}),
      },
    });
  }

  async createVehicle(userId: string, dto: CreateVendorVehicleDto) {
    const vendor = await this.requireVendor(userId);
    const brands = await this.brandsForVendor(vendor.id);
    const brand = brands.find((candidate) => candidate.id === dto.brandId);
    if (!brand) {
      throw new BadRequestException(
        'Selected brand is not enabled for your vendor account. Please contact the Master Admin to enable this brand.',
      );
    }
    const model = brand.models.find((candidate) => candidate.id === dto.modelId);
    if (!model) throw new BadRequestException(`Selected model does not belong to ${brand.name}.`);

    const { errors, value } = validateVendorVehicle(
      {
        make: brand.name,
        model: model.name,
        variant: dto.variant,
        year: dto.year,
        registrationNumber: dto.registrationNumber,
        fuelType: dto.fuelType,
        transmission: dto.transmission,
        category: dto.category,
        seatingCapacity: dto.seatingCapacity ?? '',
        colour: dto.colour,
        price: dto.price,
        description: dto.description ?? '',
        availability: dto.availability ?? true,
      },
      { brands, registeredNumbers: await this.registrationMap(), maxYear: maxVehicleYear() },
    );
    if (!value) throw new BadRequestException(errors.join(' '));

    const created = await this.createVehicleRecord(vendor.id, value, dto.photoUrls ?? [], {
      specifications: dto.specifications,
      features: dto.features,
      colours: dto.colours,
    });
    await this.audit(userId, 'vendor.vehicle.submitted', created.id, { slug: created.slug, registrationNumber: value.registrationNumber });
    await this.mail.sendVehicleSubmitted(vendor, created, 1);
    return this.getVehicle(userId, created.id);
  }

  async updateVehicle(userId: string, id: string, dto: UpdateVendorVehicleDto) {
    const vendor = await this.requireVendor(userId);
    const existing = await this.prisma.vehicle.findFirst({
      where: { id, vendorId: vendor.id },
      include: { brand: { select: { id: true, name: true } }, model: { select: { id: true, name: true } } },
    });
    if (!existing) throw new NotFoundException('Vehicle not found.');
    if (existing.vendorApprovalStatus === 'APPROVED') {
      throw new BadRequestException('Approved vehicles cannot be edited. Please contact the Master Admin.');
    }

    const brands = await this.brandsForVendor(vendor.id);
    const brandId = dto.brandId ?? existing.brandId;
    const brand = brands.find((candidate) => candidate.id === brandId);
    if (!brand) {
      throw new BadRequestException(
        'Selected brand is not enabled for your vendor account. Please contact the Master Admin to enable this brand.',
      );
    }
    const modelId = dto.modelId ?? existing.modelId;
    const model = brand.models.find((candidate) => candidate.id === modelId);
    if (!model) throw new BadRequestException(`Selected model does not belong to ${brand.name}.`);

    const { errors, value } = validateVendorVehicle(
      {
        make: brand.name,
        model: model.name,
        variant: dto.variant ?? existing.variant ?? '',
        year: dto.year ?? existing.year,
        registrationNumber: dto.registrationNumber ?? existing.registrationNumber ?? '',
        fuelType: dto.fuelType ?? existing.fuelType,
        transmission: dto.transmission ?? existing.transmission,
        category: dto.category ?? existing.bodyStyle,
        seatingCapacity: dto.seatingCapacity ?? existing.seatingCapacity ?? '',
        colour: dto.colour ?? existing.exteriorColor,
        price: dto.price ?? existing.price,
        description: dto.description ?? existing.description ?? '',
        availability: dto.availability ?? existing.vendorAvailable,
      },
      { brands, registeredNumbers: await this.registrationMap(), excludeVehicleId: id, maxYear: maxVehicleYear() },
    );
    if (!value) throw new BadRequestException(errors.join(' '));

    const resubmitting = existing.vendorApprovalStatus !== 'PENDING' || existing.vendorReviewNote;
    await this.prisma.$transaction(async (tx) => {
      await tx.vehicle.update({
        where: { id },
        data: {
          brandId: value.brandId,
          modelId: value.modelId,
          variant: value.variant,
          year: value.year,
          price: value.price,
          fuelType: value.fuelType,
          transmission: value.transmission,
          bodyStyle: value.category,
          seatingCapacity: value.seatingCapacity,
          exteriorColor: value.colour,
          description: value.description,
          registrationNumber: value.registrationNumber,
          vendorAvailable: value.availability,
          vendorApprovalStatus: 'PENDING',
          vendorReviewNote: null,
          vendorSubmittedAt: new Date(),
          publicationStatus: 'UNPUBLISHED',
          status: 'DRAFT',
        },
      });
      await tx.vehicleColour.deleteMany({ where: { vehicleId: id } });
      await tx.vehicleColour.create({
        data: { vehicleId: id, name: value.colour, previewHex: '#9CA3AF', finish: 'metallic', sortOrder: 0 },
      });
    });
    await this.audit(userId, resubmitting ? 'vendor.vehicle.resubmitted' : 'vendor.vehicle.updated', id, {
      slug: existing.slug,
      registrationNumber: value.registrationNumber,
    });
    // An edit returns the car to PENDING, so this can empty the stock too.
    await this.notifyIfStockEmpty(vendor.id);
    return this.getVehicle(userId, id);
  }

  async deleteVehicle(userId: string, id: string) {
    const vendor = await this.requireVendor(userId);
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id, vendorId: vendor.id },
      include: { images: { select: { storageKey: true } } },
    });
    if (!vehicle) throw new NotFoundException('Vehicle not found.');
    if (vehicle.vendorApprovalStatus === 'APPROVED') {
      throw new BadRequestException('Approved vehicles cannot be deleted. Please contact the Master Admin.');
    }
    try {
      await this.prisma.vehicle.delete({ where: { id } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new ConflictException('This vehicle is referenced by other records and cannot be deleted. Please contact the Master Admin.');
      }
      throw error;
    }
    for (const image of vehicle.images) {
      if (image.storageKey) await this.storage.remove(image.storageKey);
    }
    await this.audit(userId, 'vendor.vehicle.deleted', id, { slug: vehicle.slug });
    await this.notifyIfStockEmpty(vendor.id);
    return { deleted: true };
  }

  /**
   * Tell a vendor when their stock has run out.
   *
   * "Out of stock" means no car of theirs is both approved and marked
   * available, which is exactly the condition under which buyers stop
   * seeing them. Called after anything that can take the last one away.
   *
   * A vendor is told once per empty spell: if an unread notice is already
   * waiting, no second one is written, so clearing five cars in a row does
   * not send five emails. Neither the notification nor the email may break
   * the action that triggered it — a delete that worked must not fail
   * because a mail server did.
   */
  private async notifyIfStockEmpty(vendorId: string) {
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

      const waiting = await this.prisma.vehicle.count({
        where: { vendorId, vendorApprovalStatus: 'PENDING' },
      });

      await this.prisma.notification.create({
        data: {
          userId: vendor.userId ?? null,
          type: 'vendor.stock.empty',
          title: 'Your stock list is empty',
          message: waiting
            ? `No cars of yours are live. ${waiting} ${waiting === 1 ? 'is' : 'are'} awaiting Master Admin approval. Add more stock or update what you have.`
            : 'No cars of yours are live on PrimeDrive4U. Add your stock, or mark a car available again, so buyers can find you.',
          metadata: { vendorId, awaitingApproval: waiting },
        },
      });

      await this.mail.sendStockEmpty(vendor);
    } catch {
      // Never let a reminder break the action that prompted it.
    }
  }

  // ── Portal: vehicle images ───────────────────────────────────────────────

  async uploadImages(userId: string, id: string, files: Express.Multer.File[] | undefined) {
    const vendor = await this.requireVendor(userId);
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id, vendorId: vendor.id },
      include: {
        brand: { select: { name: true } },
        model: { select: { name: true } },
        images: { select: { id: true, isPrimary: true, order: true } },
      },
    });
    if (!vehicle) throw new NotFoundException('Vehicle not found.');
    if (vehicle.vendorApprovalStatus === 'APPROVED') {
      throw new BadRequestException('Approved vehicles cannot be edited. Please contact the Master Admin.');
    }
    if (!files || files.length === 0) throw new BadRequestException('Choose at least one image to upload.');
    if (vehicle.images.length + files.length > MAX_VEHICLE_IMAGES) {
      throw new BadRequestException(`A vehicle can have up to ${MAX_VEHICLE_IMAGES} images.`);
    }

    const prepared: { buffer: Buffer; ext: string }[] = [];
    for (const file of files) {
      const kind = sniffImage(file.buffer);
      if (!kind) throw new BadRequestException('Only JPG, PNG or WebP images are supported.');
      prepared.push({ buffer: file.buffer, ext: kind.ext });
    }

    let nextOrder = vehicle.images.reduce((max, image) => Math.max(max, image.order), -1) + 1;
    let hasPrimary = vehicle.images.some((image) => image.isPrimary);
    for (const item of prepared) {
      const stored = await this.storage.put(`vendors/${vendor.id}/vehicles/${vehicle.id}`, `image.${item.ext}`, item.buffer);
      await this.prisma.vehicleImage.create({
        data: {
          vehicleId: vehicle.id,
          url: stored.url,
          storageKey: stored.storageKey,
          alt: `${vehicle.year} ${vehicle.brand.name} ${vehicle.model.name}`,
          order: nextOrder,
          isPrimary: !hasPrimary,
        },
      });
      hasPrimary = true;
      nextOrder += 1;
    }
    await this.audit(userId, 'vendor.vehicle.images_uploaded', id, { count: prepared.length });
    return this.getVehicle(userId, id);
  }

  async deleteImage(userId: string, id: string, imageId: string) {
    const vendor = await this.requireVendor(userId);
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id, vendorId: vendor.id },
      include: { images: { orderBy: [{ isPrimary: 'desc' }, { order: 'asc' }] } },
    });
    if (!vehicle) throw new NotFoundException('Vehicle not found.');
    if (vehicle.vendorApprovalStatus === 'APPROVED') {
      throw new BadRequestException('Approved vehicles cannot be edited. Please contact the Master Admin.');
    }
    const image = vehicle.images.find((candidate) => candidate.id === imageId);
    if (!image) throw new NotFoundException('Image not found.');
    await this.prisma.vehicleImage.delete({ where: { id: imageId } });
    if (image.isPrimary) {
      const next = vehicle.images.find((candidate) => candidate.id !== imageId);
      if (next) await this.prisma.vehicleImage.update({ where: { id: next.id }, data: { isPrimary: true } });
    }
    if (image.storageKey) await this.storage.remove(image.storageKey);
    return this.getVehicle(userId, id);
  }

  // ── Portal: Excel bulk upload ────────────────────────────────────────────

  async bulkTemplate(userId: string) {
    const vendor = await this.requireVendor(userId);
    return buildVendorVehicleTemplate(await this.brandsForVendor(vendor.id));
  }

  async bulkValidate(userId: string, file: Express.Multer.File | undefined) {
    const vendor = await this.requireVendor(userId);
    if (!file) throw new BadRequestException('Upload the filled bulk-upload Excel template (.xlsx).');
    if (!/\.xlsx$/i.test(file.originalname) && !/spreadsheetml/i.test(file.mimetype || '')) {
      throw new BadRequestException('Upload a valid .xlsx workbook.');
    }
    const brands = await this.brandsForVendor(vendor.id);
    const registeredNumbers = await this.registrationMap();
    const parsedRows = await parseVendorWorkbook(file.buffer);
    const seenInFile = new Map<string, number>();
    const emptyMap = new Map<string, string>();
    const maxYear = maxVehicleYear();

    const rows = parsedRows.map((parsed) => {
      const input = parsed.input;
      const base = {
        row: parsed.row,
        sheet: parsed.sheet,
        make: String(input.make ?? '').trim(),
        model: String(input.model ?? '').trim(),
        variant: String(input.variant ?? '').trim(),
        year: input.year ?? '',
        registrationNumber: String(input.registrationNumber ?? '').trim(),
        fuelType: String(input.fuelType ?? '').trim(),
        transmission: String(input.transmission ?? '').trim(),
        category: String(input.category ?? '').trim(),
        seatingCapacity: input.seatingCapacity ?? '',
        colour: String(input.colour ?? '').trim(),
        price: input.price ?? '',
        description: String(input.description ?? '').trim(),
        availability: input.availability ?? '',
        imageUrls: input.imageUrls ?? '',
      };

      if (parsed.sheetError) {
        return { ...base, status: 'invalid' as const, errors: [parsed.sheetError] };
      }

      const { errors, value } = validateVendorVehicle(input, {
        brands,
        registeredNumbers: emptyMap,
        maxYear,
      });
      if (!value) return { ...base, status: 'invalid' as const, errors: errors.length ? errors : ['Row is invalid.'] };

      const key = compactRegistration(value.registrationNumber);
      const existingId = registeredNumbers.get(key);
      const earlierRow = seenInFile.get(key);
      if (existingId) {
        return {
          ...base,
          registrationNumber: value.registrationNumber,
          status: 'duplicate' as const,
          errors: [`A vehicle with registration number ${value.registrationNumber} already exists in inventory.`],
        };
      }
      if (earlierRow) {
        return {
          ...base,
          registrationNumber: value.registrationNumber,
          status: 'duplicate' as const,
          errors: [`Duplicate registration number in this file — also on row ${earlierRow}.`],
        };
      }
      seenInFile.set(key, parsed.row);
      return { ...base, registrationNumber: value.registrationNumber, status: 'valid' as const, errors: [] as string[] };
    });

    const summary = {
      total: rows.length,
      valid: rows.filter((row) => row.status === 'valid').length,
      invalid: rows.filter((row) => row.status === 'invalid').length,
      duplicate: rows.filter((row) => row.status === 'duplicate').length,
    };
    return { ...summary, fileName: file.originalname, rows };
  }

  async bulkCommit(userId: string, rows: Record<string, unknown>[]) {
    const vendor = await this.requireVendor(userId);
    const brands = await this.brandsForVendor(vendor.id);
    const registeredNumbers = await this.registrationMap();
    const maxYear = maxVehicleYear();
    const seenInFile = new Map<string, number>();
    const vehicleIds: string[] = [];
    const skipped: { row: number; errors: string[] }[] = [];
    let firstCreated: { id: string; slug: string; year: number; variant: string | null; registrationNumber: string | null } | null = null;

    for (let index = 0; index < rows.length; index++) {
      const raw = rows[index] || {};
      const rowNumber = Number(raw.row) || index + 1;
      const input: VehicleRuleInput = {
        make: raw.make,
        model: raw.model,
        variant: raw.variant,
        year: raw.year,
        registrationNumber: raw.registrationNumber,
        fuelType: raw.fuelType,
        transmission: raw.transmission,
        category: raw.category,
        seatingCapacity: raw.seatingCapacity,
        colour: raw.colour,
        price: raw.price,
        description: raw.description,
        availability: raw.availability,
        imageUrls: raw.imageUrls,
      };

      const { errors, value } = validateVendorVehicle(input, { brands, registeredNumbers, maxYear });
      if (!value) {
        skipped.push({ row: rowNumber, errors: errors.length ? errors : ['Row is invalid.'] });
        continue;
      }
      const key = compactRegistration(value.registrationNumber);
      const earlier = seenInFile.get(key);
      if (earlier) {
        skipped.push({ row: rowNumber, errors: [`Duplicate registration number in this submission — same as row ${earlier}.`] });
        continue;
      }
      try {
        // Came out of an uploaded workbook, not a form.
        const created = await this.createVehicleRecord(vendor.id, value, value.imageUrls, {}, 'SPREADSHEET');
        registeredNumbers.set(key, created.id);
        seenInFile.set(key, rowNumber);
        vehicleIds.push(created.id);
        if (!firstCreated) {
          firstCreated = {
            id: created.id,
            slug: created.slug,
            year: created.year,
            variant: created.variant,
            registrationNumber: created.registrationNumber,
          };
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Could not save this row.';
        skipped.push({ row: rowNumber, errors: [message] });
      }
    }

    if (vehicleIds.length) {
      await this.audit(userId, 'vendor.vehicles.bulk_submitted', vehicleIds[0], {
        created: vehicleIds.length,
        skipped: skipped.length,
        vendorId: vendor.id,
      });
      if (firstCreated) {
        await this.mail.sendVehicleSubmitted(vendor, { ...firstCreated, id: vendor.id }, vehicleIds.length);
      }
    }
    return { created: vehicleIds.length, vehicleIds, skipped };
  }
}
