import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { requireSelectedVehicleBrand } from '../brands/vehicle-brand-selection';
import { requireActiveLocations } from '../locations/location-policy';
import { StorageService } from './storage/storage.service';
import { JobQueueService } from './pipeline/job-queue.service';
import { PipelineService } from './pipeline/pipeline.service';
import { ModelDiscoveryService, MAX_MODEL_BYTES, toVehicleQuery } from './discovery/model-discovery.service';
import { lookupVehicleDetails } from './discovery/vehicle-details-lookup';
import { canonicalMakeName } from './discovery/canonical-make';
import { discoverManufacturerPhotos } from './images/manufacturer-photos';
import { checkGlbHeader } from './gltf/gltf-io';
import { applyAdminMapping, MaterialMapping } from './gltf/material-classifier';
import { buildRenderingParameters } from './colours/colour-presets';
import { sniffImage } from './security/file-sniff';
import {
  ColourInputDto, CreateConfiguratorVehicleDto, IdentityDecisionDto, ModelUploadDto,
  RenderUploadDto, UpdateConfiguratorVehicleDto, UpdateMaterialMappingsDto,
} from './dto/configurator.dto';

export const MAX_REFERENCE_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_RENDER_BYTES = 6 * 1024 * 1024;

export function slugify(text: string): string {
  return text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}

/** Dealer sheets are written in capitals; these fields read better in title case. */
function titleCaseWords(text: string) {
  const trimmed = text.trim();
  if (!trimmed || trimmed !== trimmed.toUpperCase()) return trimmed;
  return trimmed
    .split(/\s+/)
    .map((word) => {
      if (!word) return word;
      const core = word.replace(/[^A-Za-z0-9]/g, '');
      const isAcronym = word === word.toUpperCase() && core.length <= 3;
      return isAcronym || /[0-9]/.test(core) ? word : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

@Injectable()
export class ConfiguratorAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly jobs: JobQueueService,
    private readonly pipeline: PipelineService,
    private readonly discovery: ModelDiscoveryService,
  ) {}

  // ── Vehicles ───────────────────────────────────────────────────────────

  async createVehicle(dto: CreateConfiguratorVehicleDto, userId?: string) {
    const selectedMake = await requireSelectedVehicleBrand(this.prisma, dto.make);
    const locationIds = dto.locationIds ?? [];
    const locations = locationIds.length ? await requireActiveLocations(this.prisma, locationIds) : [];
    if (dto.photoMode && (!dto.price || dto.colours.some((c) => !c.imageUrl))) {
      throw new BadRequestException('Photo mode requires a positive price and an image for every colour.');
    }
    this.assertUniqueColourNames(dto.colours);
    const featureRows = (dto.features ?? [])
      .map((feature) => ({ name: feature.name.trim(), category: feature.category?.trim() || null }))
      .filter((feature) => feature.name)
      .filter((feature, index, all) => all.findIndex((other) => other.name.toLowerCase() === feature.name.toLowerCase()) === index);
    const brand = await this.findOrCreateBrand(selectedMake);
    const model = await this.findOrCreateModel(brand.id, dto.model.trim(), dto.bodyType);
    const slug = await this.uniqueSlug(slugify(`${brand.name} ${model.name} ${dto.year} ${dto.variant}`));

    const vehicle = await this.prisma.vehicle.create({
      data: {
        // Typed into Add Vehicle by an admin.
        entryMethod: 'MANUAL',
        slug,
        brandId: brand.id,
        locationId: locationIds[0] ?? null,
        ...(locations.length ? { locations: { connect: locations } } : {}),
        modelId: model.id,
        variant: dto.variant.trim(),
        year: dto.year,
        generation: dto.generation?.trim() || null,
        market: dto.market?.trim() || null,
        registrationState: dto.registrationState ?? null,
        condition: 'NEW',
        price: dto.price ?? 0,
        currency: dto.currency || 'INR',
        priceVerified: dto.priceVerified ?? false,
        mileage: 0,
        fuelType: dto.fuelType,
        transmission: dto.transmission,
        drivetrain: dto.drivetrain || null,
        bodyStyle: dto.bodyType,
        exteriorColor: dto.colours[0].name,
        interiorOptions: dto.interiorOptions ?? [],
        wheelOptions: dto.wheelOptions ?? [],
        interiorColor: dto.interiorOptions?.[0] ?? null,
        specifications: (dto.specifications ?? undefined) as Prisma.InputJsonValue | undefined,
        manufacturerUrl: dto.manufacturerUrl || null,
        description: dto.description || null,
        // Every new car — photo previews included — lands in inventory
        // unpublished so a staff member can review and publish it. Cars go
        // live on their manufacturer photos; no 3D package is required.
        status: 'DRAFT',
        assetStatus: 'APPROVED',
        publicationStatus: 'UNPUBLISHED',
        configuratorPublishedAt: null,
        colours: { create: dto.colours.map((c, i) => this.colourData(c, i)) },
        ...(featureRows.length ? { features: { create: featureRows } } : {}),
      },
    });
    await this.audit(userId, 'configurator.vehicle.create', vehicle.id, { slug });

    // 3D generation is no longer part of the create flow: waiting for a model
    // used to hold cars back from going live. The listing publishes on photos.
    return { vehicle: await this.getVehicle(vehicle.id), job: null };
  }

  /** Create or update a vehicle from a price-sheet row (bulk XLSX import).
   *  Matches on (brand, model, variant case-insensitive, year) so re-importing
   *  the same price list keeps the catalog in sync instead of duplicating cars. */
  async upsertVehicleFromPriceRow(
    row: {
      make: string; model: string; variant: string; year: number;
      fuelType: string; transmission: string; colour: string; exShowroom: number;
      registration?: string;
    },
    opts: { bodyType?: string; publish?: boolean },
    userId?: string,
  ) {
    const selectedMake = await requireSelectedVehicleBrand(this.prisma, row.make);
    const brand = await this.findOrCreateBrand(selectedMake);
    const modelName = titleCaseWords(row.model);
    const model = await this.findOrCreateModel(brand.id, modelName, opts.bodyType);
    const variant = titleCaseWords(row.variant);
    const priceRupees = Math.round(row.exShowroom / 100); // sheet prices are paise; Vehicle.price is whole rupees
    const colourName = titleCaseWords(row.colour) || 'Standard';
    const fuelType = row.fuelType ? titleCaseWords(row.fuelType) : '';
    const transmission = row.transmission ? titleCaseWords(row.transmission) : '';
    const neutralHex = '#8a919c';
    const neutralRendering = (hex: string) =>
      ({ ...buildRenderingParameters(hex, 'metallic'), finish: 'metallic' }) as unknown as Prisma.InputJsonValue;
    // The sheet's REGISTRATION column is the home state (TN / PY / BH) used
    // for the on-road price and the quotation.
    const state = (row.registration ?? '').trim().toUpperCase();
    const registrationState = (['TN', 'PY', 'BH'] as const).find((value) => value === state) ?? null;

    const existing = await this.prisma.vehicle.findFirst({
      where: {
        brandId: brand.id, modelId: model.id, year: row.year,
        variant: { equals: variant, mode: 'insensitive' },
      },
      orderBy: { updatedAt: 'desc' },
    });

    if (existing) {
      await this.prisma.vehicle.update({
        where: { id: existing.id },
        data: {
          price: priceRupees || existing.price,
          fuelType: fuelType || existing.fuelType,
          transmission: transmission || existing.transmission,
          ...(registrationState ? { registrationState } : {}),
        },
      });
      const haveColour = colourName
        ? await this.prisma.vehicleColour.findFirst({
            where: { vehicleId: existing.id, name: { equals: colourName, mode: 'insensitive' } },
            select: { id: true },
          })
        : null;
      if (colourName && !haveColour) {
        const count = await this.prisma.vehicleColour.count({ where: { vehicleId: existing.id } });
        await this.prisma.vehicleColour.create({
          data: {
            vehicleId: existing.id, name: colourName, previewHex: neutralHex, finish: 'metallic',
            availabilityStatus: 'UNVERIFIED', renderingParameters: neutralRendering(neutralHex), sortOrder: count,
          },
        });
      }
      await this.audit(userId, 'configurator.vehicle.price-sync', existing.id, { source: 'price-list' });
      return { vehicleId: existing.id, created: false };
    }

    const slug = await this.uniqueSlug(slugify(`${brand.name} ${model.name} ${row.year} ${variant}`));
    const publish = opts.publish ?? false;
    const vehicle = await this.prisma.vehicle.create({
      data: {
        // Built from a row of the dealer price sheet.
        entryMethod: 'SPREADSHEET',
        slug,
        brandId: brand.id,
        locationId: null,
        modelId: model.id,
        variant,
        year: row.year,
        condition: 'NEW',
        price: priceRupees,
        currency: 'INR',
        priceVerified: true,
        mileage: 0,
        fuelType: fuelType || 'Petrol',
        transmission: transmission || 'Manual',
        bodyStyle: opts.bodyType || 'Sedan',
        exteriorColor: colourName,
        market: 'India',
        registrationState,
        status: publish ? 'AVAILABLE' : 'DRAFT',
        assetStatus: publish ? 'PUBLISHED' : 'APPROVED',
        publicationStatus: publish ? 'PUBLISHED' : 'UNPUBLISHED',
        configuratorPublishedAt: publish ? new Date() : null,
        colours: {
          create: [{
            name: colourName, previewHex: neutralHex, finish: 'metallic',
            availabilityStatus: 'UNVERIFIED', renderingParameters: neutralRendering(neutralHex), sortOrder: 0,
          }],
        },
      },
    });
    await this.audit(userId, 'configurator.vehicle.create', vehicle.id, { source: 'price-list' });
    return { vehicleId: vehicle.id, created: true };
  }

  async listVehicles() {
    const vehicles = await this.prisma.vehicle.findMany({
      include: {
        brand: { select: { name: true, slug: true, logoUrl: true } },
        model: { select: { name: true } },
        assetJobs: { orderBy: { createdAt: 'desc' }, take: 1, select: { id: true, jobStatus: true, progress: true, processingStage: true, errorMessage: true, updatedAt: true } },
        assets: {
          where: { OR: [{ assetType: 'THUMBNAIL' }, { assetType: 'MODEL_3D_WEB', label: 'active' }, { assetType: 'AI_PREVIEW', label: 'angle:front-three-quarter' }] },
          select: { assetType: true, assetUrl: true, previewUrl: true, identityVerificationStatus: true },
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { colours: true } },
        // Who listed this car. Null is the Master Admin's own stock.
        vendor: { select: { id: true, businessName: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 200,
    });

    // Standing stock per source, counted in one query rather than per row.
    // The null group is the Master Admin's own cars, which is why this does
    // not filter vendorId out: an admin wants to see their stock running
    // down as much as a vendor's.
    const grouped = await this.prisma.vehicle.groupBy({
      by: ['vendorId'],
      _count: { _all: true },
    });
    const stockBySource = new Map(grouped.map((row) => [row.vendorId, row._count._all]));

    return vehicles.map((v) => {
      const web = v.assets.find((a) => a.assetType === 'MODEL_3D_WEB');
      const thumb = v.assets.find((a) => a.assetType === 'THUMBNAIL') || v.assets.find((a) => a.assetType === 'AI_PREVIEW');
      return {
        id: v.id, slug: v.slug, make: v.brand.name, model: v.model.name, year: v.year, variant: v.variant, market: v.market,
        brandSlug: v.brand.slug, brandLogoUrl: v.brand.logoUrl,
        assetStatus: v.assetStatus, publicationStatus: v.publicationStatus, colourCount: v._count.colours,
        fuelType: v.fuelType, price: v.price, currency: v.currency, vehicleStatus: v.status, createdAt: v.createdAt,
        identity: web?.identityVerificationStatus ?? null, thumbnailUrl: thumb?.assetUrl ?? thumb?.previewUrl ?? null,
        thumbnailIsAi: thumb?.assetType === 'AI_PREVIEW', latestJob: v.assetJobs[0] ?? null, updatedAt: v.updatedAt,
        source: v.vendor ? 'VENDOR' : 'ADMIN',
        vendorId: v.vendorId, vendorName: v.vendor?.businessName ?? null,
        stockCount: stockBySource.get(v.vendorId) ?? 0,
        entryMethod: v.entryMethod,
      };
    });
  }

  async getVehicle(id: string) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id },
      include: {
        locations: { select: { id: true, name: true, city: true, active: true } },
        brand: true,
        model: true,
        colours: { orderBy: { sortOrder: 'asc' } },
        features: { select: { name: true, category: true }, orderBy: [{ category: 'asc' }, { name: 'asc' }] },
        assets: { orderBy: [{ assetType: 'asc' }, { matchConfidence: 'desc' }, { createdAt: 'desc' }] },
        assetJobs: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    });
    if (!vehicle) throw new NotFoundException('Vehicle not found');
    return vehicle;
  }

  /** Edit the details shown on the review and public pages. */
  async updateVehicle(id: string, dto: UpdateConfiguratorVehicleDto, userId?: string) {
    await this.requireVehicle(id);

    const featureRows = (dto.features ?? [])
      .map((feature) => ({ name: feature.name.trim(), category: feature.category?.trim() || null }))
      .filter((feature) => feature.name)
      .filter((feature, index, all) => all.findIndex((other) => other.name.toLowerCase() === feature.name.toLowerCase()) === index);

    await this.prisma.$transaction(async (tx) => {
      await tx.vehicle.update({
        where: { id },
        data: {
          generation: dto.generation, market: dto.market, registrationState: dto.registrationState,
          variant: dto.variant, bodyStyle: dto.bodyType,
          fuelType: dto.fuelType, transmission: dto.transmission, drivetrain: dto.drivetrain,
          interiorOptions: dto.interiorOptions, wheelOptions: dto.wheelOptions, price: dto.price,
          priceVerified: dto.priceVerified, manufacturerUrl: dto.manufacturerUrl, description: dto.description,
          specifications: dto.specifications as Prisma.InputJsonValue | undefined,
        },
      });
      if (dto.features) {
        await tx.vehicleFeature.deleteMany({ where: { vehicleId: id } });
        if (featureRows.length) {
          await tx.vehicleFeature.createMany({
            data: featureRows.map((feature) => ({ vehicleId: id, ...feature })),
          });
        }
      }
    });
    await this.audit(userId, 'configurator.vehicle.update', id, { fields: Object.keys(dto) });

    return { vehicle: await this.getVehicle(id), reprocessing: false, job: null };
  }

  /**
   * Fill an existing car (typically a price-sheet import) with the same
   * manufacturer data the Add Vehicle wizard fetches: specifications,
   * equipment features and colour photos. Existing values are never
   * overwritten, so staff edits and re-imports stay safe.
   */
  async enrichVehicle(id: string, userId?: string) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id },
      include: {
        brand: true,
        model: true,
        colours: { orderBy: { sortOrder: 'asc' } },
        features: { select: { name: true } },
      },
    });
    if (!vehicle) throw new NotFoundException('Vehicle not found');

    const report = {
      specificationsAdded: 0,
      featuresAdded: 0,
      photosAdded: 0,
      warnings: [] as string[],
      message: '',
    };

    // 1) Specifications and equipment from the manufacturer/variant page.
    try {
      const details = await lookupVehicleDetails(
        vehicle.brand.name,
        vehicle.model.name,
        vehicle.year,
        vehicle.variant ?? '',
      );
      const currentSpecs = this.readSpecifications(vehicle.specifications);
      const merged: Record<string, string> = { ...currentSpecs };
      for (const [key, value] of Object.entries(details.specifications ?? {})) {
        const text = String(value ?? '').trim();
        if (!text) continue;
        if (!String(merged[key] ?? '').trim()) {
          merged[key] = text;
          report.specificationsAdded += 1;
        }
      }

      const existingFeatures = new Set(vehicle.features.map((feature) => feature.name.trim().toLowerCase()));
      const newFeatures: string[] = [];
      for (const name of details.features ?? []) {
        const text = name.trim();
        if (!text || existingFeatures.has(text.toLowerCase())) continue;
        existingFeatures.add(text.toLowerCase());
        newFeatures.push(text);
      }

      await this.prisma.$transaction([
        this.prisma.vehicle.update({
          where: { id },
          data: {
            ...(report.specificationsAdded ? { specifications: merged as Prisma.InputJsonValue } : {}),
          },
        }),
        ...(newFeatures.length
          ? [this.prisma.vehicleFeature.createMany({
              data: newFeatures.map((name) => ({ vehicleId: id, name, category: null })),
            })]
          : []),
      ]);
      report.featuresAdded = newFeatures.length;
      if (!report.specificationsAdded && !report.featuresAdded && details.message) {
        report.warnings.push(details.message);
      }
    } catch {
      report.warnings.push('Manufacturer specifications could not be fetched. Add them with Edit details.');
    }

    // 2) Colour photos. Only replaces the neutral placeholder colours added by
    // the price-sheet import, and never touches a car that already has photos.
    const hasPhoto = (colour: (typeof vehicle.colours)[number]) =>
      Boolean((colour.renderingParameters as { imageUrl?: string } | null)?.imageUrl);
    if (!vehicle.colours.some(hasPhoto)) {
      try {
        const lookup = await discoverManufacturerPhotos(vehicle.brand.name, vehicle.model.name, vehicle.year);
        const photos: ColourInputDto[] = (lookup.colours ?? [])
          .filter((colour: ColourInputDto) => colour.name?.trim() && /^https:\/\//i.test(colour.imageUrl ?? ''))
          .slice(0, 24);
        if (photos.length) {
          const sheetColour = (vehicle.exteriorColor || '').trim().toLowerCase();
          const ordered = [...photos].sort((a, b) => {
            const aMatch = a.name.toLowerCase() === sheetColour ? 0 : 1;
            const bMatch = b.name.toLowerCase() === sheetColour ? 0 : 1;
            return aMatch - bMatch;
          });
          await this.prisma.$transaction([
            this.prisma.vehicleColour.deleteMany({ where: { vehicleId: id } }),
            ...ordered.map((colour, index) =>
              this.prisma.vehicleColour.create({
                data: { vehicleId: id, ...this.colourData(colour as ColourInputDto, index) },
              }),
            ),
            this.prisma.vehicle.update({ where: { id }, data: { exteriorColor: ordered[0].name } }),
          ]);
          report.photosAdded = ordered.length;
        } else if (lookup.message) {
          report.warnings.push(lookup.message);
        }
      } catch {
        report.warnings.push('Colour photos could not be fetched. Retry, or publish with the colour details already saved.');
      }
    }

    report.message = report.specificationsAdded || report.featuresAdded || report.photosAdded
      ? [
          report.specificationsAdded ? `${report.specificationsAdded} specification${report.specificationsAdded === 1 ? '' : 's'}` : '',
          report.featuresAdded ? `${report.featuresAdded} feature${report.featuresAdded === 1 ? '' : 's'}` : '',
          report.photosAdded ? `${report.photosAdded} colour photo${report.photosAdded === 1 ? '' : 's'}` : '',
        ].filter(Boolean).join(', ') + ' filled from manufacturer data.'
      : 'No new details were found. Check the make, model and year, then retry.';

    await this.audit(userId, 'configurator.vehicle.enrich', id, { ...report, message: undefined });
    return { vehicle: await this.getVehicle(id), report };
  }

  private readSpecifications(value: Prisma.JsonValue | null): Record<string, string> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    const result: Record<string, string> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (entry == null) continue;
      const text = String(entry).trim();
      if (text) result[key] = text;
    }
    return result;
  }

  /** Replace the colour catalogue. Rendering params update instantly; colour previews are regenerated. */
  async replaceColours(id: string, colours: ColourInputDto[], userId?: string) {
    this.assertUniqueColourNames(colours);
    await this.requireVehicle(id);
    await this.prisma.$transaction([
      this.prisma.vehicleColour.deleteMany({ where: { vehicleId: id, name: { notIn: colours.map((c) => c.name) } } }),
      ...colours.map((c, i) =>
        this.prisma.vehicleColour.upsert({
          where: { vehicleId_name: { vehicleId: id, name: c.name } },
          create: { vehicleId: id, ...this.colourData(c, i) },
          update: this.colourData(c, i),
        }),
      ),
      this.prisma.vehicle.update({ where: { id }, data: { exteriorColor: colours[0].name } }),
    ]);
    await this.audit(userId, 'configurator.colours.replace', id, { count: colours.length });
    const web = await this.pipeline.activeWeb(id);
    // Colour presets affect AI colour previews and geometry renders only — not the 3D model.
    const job = web ? (await this.jobs.resumeVehicle(id, 'AI_PREVIEWS', userId)).job : null;
    return { colours: await this.prisma.vehicleColour.findMany({ where: { vehicleId: id }, orderBy: { sortOrder: 'asc' } }), job };
  }

  // ── Uploads ────────────────────────────────────────────────────────────

  async uploadModel(id: string, file: Express.Multer.File | undefined, dto: ModelUploadDto, userId?: string) {
    await this.requireVehicle(id);
    if (!file) throw new BadRequestException('A .glb file is required');
    if (file.size > MAX_MODEL_BYTES) throw new BadRequestException(`Model exceeds ${MAX_MODEL_BYTES / 1024 / 1024} MB`);
    if (!/\.glb$/i.test(file.originalname)) throw new BadRequestException('Only binary glTF (.glb) uploads are supported');
    const header = checkGlbHeader(file.buffer);
    if (!header.ok) throw new BadRequestException(header.error);

    const stored = await this.storage.put(`vehicles/${id}/models`, file.originalname, file.buffer);
    await this.discovery.supersede(id, 'MODEL_3D_SOURCE');
    const asset = await this.prisma.vehicleAsset.create({
      data: {
        vehicleId: id,
        assetType: 'MODEL_3D_SOURCE',
        label: 'active',
        assetUrl: stored.url,
        storageKey: stored.storageKey,
        sourceProvider: 'admin-upload',
        sourceUrl: dto.sourceUrl || null,
        licenceDetails: {
          label: dto.licenceLabel, url: dto.licenceUrl ?? null, attributionText: dto.attributionText ?? null,
          author: dto.author ?? null, requiresAttribution: !!dto.attributionText, uploadedByUserId: userId ?? null,
        },
        // An uploader's claim is recorded, but "exact" is only set after review.
        identityVerificationStatus: 'UNVERIFIED',
        matchConfidence: dto.claimsExactMatch === 'true' ? 1 : null,
        assetProcessingStatus: 'PENDING',
        contentHash: stored.contentHash,
        fileSizeBytes: stored.sizeBytes,
        metadata: { originalFilename: file.originalname.slice(0, 200), claimsExactMatch: dto.claimsExactMatch === 'true' },
      },
    });
    await this.prisma.vehicle.update({ where: { id }, data: { assetStatus: 'EXACT_MODEL_FOUND' } });
    await this.audit(userId, 'configurator.model.upload', id, { assetId: asset.id, sizeBytes: stored.sizeBytes });
    const { job } = await this.jobs.resumeVehicle(id, 'PREPARE_3D', userId);
    return { asset, job };
  }

  async uploadReferenceImages(id: string, files: Express.Multer.File[] | undefined, userId?: string) {
    await this.requireVehicle(id);
    if (!files?.length) throw new BadRequestException('No images uploaded');
    const existing = await this.prisma.vehicleAsset.count({ where: { vehicleId: id, assetType: 'REFERENCE_IMAGE' } });
    if (existing + files.length > 8) throw new BadRequestException('A vehicle can have at most 8 reference images');

    const created = [];
    for (const f of files) {
      if (f.size > MAX_REFERENCE_IMAGE_BYTES) throw new BadRequestException(`${f.originalname} exceeds 10 MB`);
      const kind = sniffImage(f.buffer);
      if (!kind) throw new BadRequestException(`${f.originalname} is not a JPEG, PNG or WebP image`);
      const stored = await this.storage.put(`vehicles/${id}/reference`, `reference.${kind.ext}`, f.buffer);
      created.push(
        await this.prisma.vehicleAsset.create({
          data: {
            vehicleId: id, assetType: 'REFERENCE_IMAGE', assetUrl: stored.url, previewUrl: stored.url, storageKey: stored.storageKey,
            sourceProvider: 'admin-upload', identityVerificationStatus: 'NOT_APPLICABLE', assetProcessingStatus: 'READY',
            contentHash: stored.contentHash, fileSizeBytes: stored.sizeBytes,
            metadata: { mimeType: kind.mime, originalFilename: f.originalname.slice(0, 200) },
          },
        }),
      );
    }
    await this.audit(userId, 'configurator.reference.upload', id, { count: created.length });
    return created;
  }

  /** Geometry renders captured by the admin review page from the real 3D model. */
  async uploadRender(id: string, file: Express.Multer.File | undefined, dto: RenderUploadDto) {
    if (!file) throw new BadRequestException('Render image required');
    if (file.size > MAX_RENDER_BYTES) throw new BadRequestException('Render exceeds 6 MB');
    const kind = sniffImage(file.buffer);
    if (!kind) throw new BadRequestException('Render must be JPEG, PNG or WebP');
    const web = await this.prisma.vehicleAsset.findFirst({ where: { id: dto.webAssetId, vehicleId: id, assetType: 'MODEL_3D_WEB' } });
    if (!web) throw new BadRequestException('Unknown web model');

    const assetType = dto.label === 'thumbnail' ? 'THUMBNAIL' : 'RENDER_PREVIEW';
    const old = await this.prisma.vehicleAsset.findMany({
      where: { vehicleId: id, assetType, label: dto.label, metadata: { path: ['webAssetId'], equals: web.id } },
    });
    const stored = await this.storage.put(`vehicles/${id}/renders`, `${dto.label.replace(/[:\s]+/g, '-')}.${kind.ext}`, file.buffer);
    const asset = await this.prisma.vehicleAsset.create({
      data: {
        vehicleId: id, assetType, label: dto.label, assetUrl: stored.url, previewUrl: stored.url, storageKey: stored.storageKey,
        sourceProvider: 'viewer-render', identityVerificationStatus: web.identityVerificationStatus, assetProcessingStatus: 'READY',
        isGenerated: false, contentHash: stored.contentHash, fileSizeBytes: stored.sizeBytes,
        metadata: { webAssetId: web.id, mimeType: kind.mime, renderedFrom: '3d-geometry' },
      },
    });
    for (const o of old) await this.deleteAssetRecord(o.id);
    return asset;
  }

  // ── Candidates ─────────────────────────────────────────────────────────

  async searchCandidates(id: string) {
    const vehicle = await this.prisma.vehicle.findUnique({ where: { id }, include: { brand: true, model: true } });
    if (!vehicle) throw new NotFoundException('Vehicle not found');
    const { results, errors } = await this.discovery.searchExternal(toVehicleQuery(vehicle), 10);
    const saved = await this.discovery.saveCandidates(id, results);
    return { candidates: saved, errors, providers: this.discovery.providerStatus() };
  }

  async importCandidate(id: string, assetId: string, licenceAcknowledged: boolean, userId?: string) {
    const asset = await this.discovery.importCandidate(id, assetId, { licenceAcknowledged, byUserId: userId });
    await this.prisma.vehicle.update({ where: { id }, data: { assetStatus: 'EXACT_MODEL_FOUND' } });
    await this.audit(userId, 'configurator.candidate.import', id, { candidateId: assetId, assetId: asset.id, licenceAcknowledged });
    const { job } = await this.jobs.resumeVehicle(id, 'PREPARE_3D', userId);
    return { asset, job };
  }

  // ── Review ─────────────────────────────────────────────────────────────

  async updateMaterialMappings(assetId: string, dto: UpdateMaterialMappingsDto, userId?: string) {
    const web = await this.prisma.vehicleAsset.findFirst({ where: { id: assetId, assetType: 'MODEL_3D_WEB' } });
    if (!web) throw new NotFoundException('Web model not found');
    const base = web.materialMappings as unknown as MaterialMapping | null;
    if (!base?.entries) throw new BadRequestException('Model has not been classified yet');
    const known = new Set(base.entries.map((e) => e.name));
    const unknown = dto.materials.filter((m) => !known.has(m.name));
    if (unknown.length) throw new BadRequestException(`Unknown material(s): ${unknown.map((u) => u.name).join(', ')}`);

    const mapping = applyAdminMapping(base, dto.materials);
    await this.prisma.vehicleAsset.update({
      where: { id: web.id },
      data: {
        materialMappings: mapping as unknown as Prisma.InputJsonValue,
        assetProcessingStatus: mapping.status === 'needs_preparation' ? 'NEEDS_PREPARATION' : 'READY',
      },
    });
    await this.audit(userId, 'configurator.materials.update', web.vehicleId, { assetId, bodyPaint: mapping.bodyPaintMaterials });
    const job = dto.resumePipeline === false || mapping.status === 'needs_preparation'
      ? null
      : (await this.jobs.resumeVehicle(web.vehicleId, 'MAP_MATERIALS', userId)).job;
    return { mapping, job };
  }

  /** Verify identity on the active source + web model (they describe the same geometry). */
  async decideIdentity(assetId: string, dto: IdentityDecisionDto, userId?: string) {
    const asset = await this.prisma.vehicleAsset.findFirst({
      where: { id: assetId, assetType: { in: ['MODEL_3D_SOURCE', 'MODEL_3D_WEB'] } },
    });
    if (!asset) throw new NotFoundException('Model asset not found');
    if (dto.status === 'APPROVED_APPROXIMATE' && !dto.note) {
      throw new BadRequestException('Explain what differs from the real vehicle when approving an approximate model');
    }
    const decision = { status: dto.status, note: dto.note ?? null, byUserId: userId ?? null, at: new Date().toISOString() };
    const targets = await this.prisma.vehicleAsset.findMany({
      where: { vehicleId: asset.vehicleId, assetType: { in: ['MODEL_3D_SOURCE', 'MODEL_3D_WEB'] }, label: 'active' },
    });
    for (const t of targets) {
      await this.prisma.vehicleAsset.update({
        where: { id: t.id },
        data: {
          identityVerificationStatus: dto.status,
          metadata: { ...((t.metadata as object) || {}), identityDecision: decision } as Prisma.InputJsonValue,
        },
      });
    }
    await this.prisma.vehicleAsset.updateMany({
      where: { vehicleId: asset.vehicleId, assetType: { in: ['RENDER_PREVIEW', 'THUMBNAIL'] } },
      data: { identityVerificationStatus: dto.status },
    });
    if (dto.status === 'REJECTED') {
      await this.prisma.vehicle.update({ where: { id: asset.vehicleId }, data: { assetStatus: 'MODEL_UNAVAILABLE' } });
    } else if (dto.status === 'VERIFIED_EXACT') {
      const v = await this.prisma.vehicle.findUniqueOrThrow({ where: { id: asset.vehicleId } });
      if (['SEARCHING_MODEL', 'MODEL_UNAVAILABLE'].includes(v.assetStatus)) {
        await this.prisma.vehicle.update({ where: { id: v.id }, data: { assetStatus: 'EXACT_MODEL_FOUND' } });
      }
    }
    await this.audit(userId, 'configurator.identity.decide', asset.vehicleId, decision);
    return this.getVehicle(asset.vehicleId);
  }

  async approve(id: string, userId?: string, note?: string) {
    const qa = await this.pipeline.buildQaReport(id);
    if (qa.blocking.length) throw new BadRequestException(`Cannot approve: ${qa.blocking.join('; ')}`);
    const web = await this.pipeline.activeWeb(id);
    await this.prisma.vehicleAsset.update({
      where: { id: web!.id },
      data: { metadata: { ...((web!.metadata as object) || {}), approval: { at: new Date().toISOString(), byUserId: userId ?? null, note: note ?? null, qa } } as Prisma.InputJsonValue },
    });
    await this.prisma.vehicle.update({ where: { id }, data: { assetStatus: 'APPROVED' } });
    await this.audit(userId, 'configurator.package.approve', id, { webAssetId: web!.id });
    return this.getVehicle(id);
  }

  async reject(id: string, userId?: string, note?: string) {
    await this.prisma.vehicle.update({ where: { id }, data: { assetStatus: 'READY_FOR_REVIEW' } });
    const web = await this.pipeline.activeWeb(id);
    if (web) {
      const meta = { ...((web.metadata as Record<string, unknown>) || {}) };
      delete meta.approval;
      await this.prisma.vehicleAsset.update({ where: { id: web.id }, data: { metadata: { ...meta, rejection: { at: new Date().toISOString(), byUserId: userId ?? null, note: note ?? null } } as Prisma.InputJsonValue } });
    }
    await this.audit(userId, 'configurator.package.reject', id, { note });
    return this.getVehicle(id);
  }

  /**
   * Publish. Cars go live on their manufacturer colours/photos; no 3D model,
   * QA report or model-candidate decision is required (or waited on). The only
   * guard is that the car has at least one colour so the listing is not blank.
   * `marketingOnly` is kept for API compatibility and recorded in the audit.
   */
  async publish(id: string, marketingOnly: boolean, userId?: string) {
    const v = await this.requireVehicle(id);
    const colourCount = await this.prisma.vehicleColour.count({ where: { vehicleId: id } });
    if (!colourCount) throw new BadRequestException('Add at least one colour before publishing.');
    const photoPreview = await this.hasPhotoPreviews(id);
    await this.prisma.vehicle.update({
      where: { id },
      data: {
        publicationStatus: 'PUBLISHED',
        configuratorPublishedAt: new Date(),
        assetStatus: 'PUBLISHED',
        status: v.status === 'DRAFT' ? 'AVAILABLE' : v.status,
        publishedAt: v.publishedAt ?? new Date(),
      },
    });
    await this.audit(userId, 'configurator.publish', id, {
      mode: photoPreview ? 'photo-preview' : 'colours-only',
      photoPreview,
      marketingOnly,
    });
    return this.getVehicle(id);
  }

  /** True when every colour has a manufacturer photo (Add Vehicle photo mode). */
  private async hasPhotoPreviews(vehicleId: string) {
    const colours = await this.prisma.vehicleColour.findMany({
      where: { vehicleId },
      select: { renderingParameters: true },
    });
    return (
      colours.length > 0 &&
      colours.every((c) => {
        const imageUrl = (c.renderingParameters as Record<string, unknown> | null)?.imageUrl;
        return typeof imageUrl === 'string' && /^https?:\/\//i.test(imageUrl);
      })
    );
  }

  async unpublish(id: string, userId?: string) {
    const v = await this.requireVehicle(id);
    await this.prisma.vehicle.update({
      where: { id },
      data: { publicationStatus: 'UNPUBLISHED', assetStatus: v.assetStatus === 'PUBLISHED' ? 'APPROVED' : v.assetStatus },
    });
    await this.audit(userId, 'configurator.unpublish', id, {});
    return this.getVehicle(id);
  }

  async findApprovedWeb(vehicleId: string) {
    const candidates = await this.prisma.vehicleAsset.findMany({
      where: {
        vehicleId,
        assetType: 'MODEL_3D_WEB',
        identityVerificationStatus: { in: ['VERIFIED_EXACT', 'APPROVED_APPROXIMATE'] },
        assetProcessingStatus: 'READY',
      },
      orderBy: { updatedAt: 'desc' },
      take: 20,
    });
    return candidates.find((a) => !!(a.metadata as any)?.approval) ?? null;
  }

  async deleteAsset(assetId: string, userId?: string) {
    const asset = await this.prisma.vehicleAsset.findUnique({ where: { id: assetId } });
    if (!asset) throw new NotFoundException('Asset not found');
    if (asset.assetType === 'MODEL_3D_WEB' && (asset.metadata as any)?.approval) {
      const v = await this.prisma.vehicle.findUniqueOrThrow({ where: { id: asset.vehicleId } });
      if (v.publicationStatus === 'PUBLISHED') throw new BadRequestException('Unpublish the vehicle before deleting its approved model');
    }
    await this.deleteAssetRecord(assetId);
    await this.audit(userId, 'configurator.asset.delete', asset.vehicleId, { assetId, assetType: asset.assetType });
    return { deleted: true };
  }

  // ── helpers ────────────────────────────────────────────────────────────

  private async deleteAssetRecord(assetId: string) {
    const asset = await this.prisma.vehicleAsset.delete({ where: { id: assetId } });
    if (asset.storageKey) {
      const shared = await this.prisma.vehicleAsset.count({ where: { storageKey: asset.storageKey } });
      if (shared === 0) await this.storage.remove(asset.storageKey);
    }
  }

  private colourData(c: ColourInputDto, sortOrder: number) {
    const finish = c.finish || 'metallic';
    return {
      name: c.name.trim(),
      manufacturerPaintCode: c.manufacturerPaintCode?.trim() || null,
      previewHex: c.previewHex.toLowerCase(),
      finish,
      availabilityStatus: c.availabilityStatus || 'UNVERIFIED',
      renderingParameters: { ...buildRenderingParameters(c.previewHex, finish), finish, ...(c.imageUrl ? { imageUrl: c.imageUrl } : {}) } as unknown as Prisma.InputJsonValue,
      sortOrder,
    };
  }

  private assertUniqueColourNames(colours: ColourInputDto[]) {
    const names = colours.map((c) => c.name.trim().toLowerCase());
    if (new Set(names).size !== names.length) throw new BadRequestException('Colour names must be unique');
  }

  private async requireVehicle(id: string) {
    const v = await this.prisma.vehicle.findUnique({ where: { id } });
    if (!v) throw new NotFoundException('Vehicle not found');
    return v;
  }

  private async findOrCreateBrand(name: string) {
    // Store the make under its known spelling, so a brand typed as "tata"
    // is not published as "tata" and does not drift away from the lookup
    // tables that fill in its photos and specifications.
    const canonical = canonicalMakeName(name);
    const slug = slugify(canonical);
    const found = await this.prisma.brand.findFirst({
      where: { OR: [{ slug }, { name: { equals: canonical, mode: 'insensitive' } }] },
    });
    return found ?? this.prisma.brand.create({ data: { name: canonical, slug } });
  }

  private async findOrCreateModel(brandId: string, name: string, bodyStyle?: string) {
    const slug = slugify(name);
    const found = await this.prisma.model.findUnique({ where: { brandId_slug: { brandId, slug } } });
    return found ?? this.prisma.model.create({ data: { brandId, name, slug, bodyStyle } });
  }

  private async uniqueSlug(base: string) {
    let slug = base;
    for (let i = 2; await this.prisma.vehicle.findUnique({ where: { slug }, select: { id: true } }); i++) slug = `${base}-${i}`;
    return slug;
  }

  private async audit(userId: string | undefined, action: string, entityId: string, metadata: object) {
    await this.prisma.auditLog
      .create({ data: { userId: userId ?? null, action, entity: 'Vehicle', entityId, metadata: metadata as Prisma.InputJsonValue } })
      .catch(() => undefined);
  }
}
