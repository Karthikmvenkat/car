import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { createHash, randomUUID } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { SALES_ROLES } from '../../common/auth-roles';
import { PUBLIC_VEHICLE_VISIBILITY } from '../../common/public-vehicle-visibility';
import {
  CreateManualQuotationDto,
  CreateQuotationDto,
  CreateQuotationRevisionDto,
  QuotationPageDto,
  QuotationStatusDto,
  QuotationVehicleSearchDto,
  SaveQuotationSettingsDto,
} from './quotations.dto';
import { DEFAULT_QUOTATION_SETTINGS } from './quotation-settings';
import {
  quotationTotal,
  QuoteSnapshot,
  renderQuotation,
  normalizeQuotationImage,
} from './quotation-pdf';
import { renderQuotationXlsx } from './quotation-xlsx';
const sharp: typeof import('sharp').default = require('sharp');
const hash = (value: string | Buffer) =>
  createHash('sha256').update(value).digest('hex');

/**
 * Fetches a manufacturer colour photo from the listing and turns it into the
 * small JPEG data URL the quotation PDF embeds. Best effort only: if the host
 * refuses, times out or returns anything unexpected the quote is still created
 * without a photo.
 */
async function inlineVehiclePhoto(url: string): Promise<string | undefined> {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || !parsed.hostname.includes('.')) return;
    if (
      parsed.hostname === 'localhost' ||
      /^[\d.]+$/.test(parsed.hostname) ||
      parsed.hostname.endsWith('.local')
    )
      return;
    const response = await fetch(url, {
      signal: AbortSignal.timeout(6000),
      redirect: 'follow',
      headers: { accept: 'image/jpeg,image/png,image/webp;q=0.9' },
    });
    if (!response.ok) return;
    const type = (response.headers.get('content-type') ?? '')
      .split(';')[0]
      .trim()
      .toLowerCase();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(type)) return;
    const source = Buffer.from(await response.arrayBuffer());
    if (!source.length || source.length > 8 * 1024 * 1024) return;
    for (const [width, quality] of [
      [1200, 82],
      [960, 78],
      [760, 74],
    ] as const) {
      const jpeg = await sharp(source, {
        limitInputPixels: 20_000_000,
        failOn: 'warning',
      })
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .flatten({ background: '#ffffff' })
        .jpeg({ quality })
        .toBuffer();
      if (jpeg.length <= 480 * 1024)
        return 'data:image/jpeg;base64,' + jpeg.toString('base64');
    }
    return;
  } catch {
    return;
  }
}
const revisionFields = {
  id: true,
  number: true,
  totalPaise: true,
  createdAt: true,
  createdById: true,
  snapshot: true,
} as const;
@Injectable()
export class QuotationsService {
  constructor(private readonly db: PrismaService) {}
  async settings() {
    const record = await this.db.quotationSettings.findUnique({
      where: { id: 'default' },
    });
    return {
      ...(record
        ? (record.values as unknown as Omit<
            SaveQuotationSettingsDto,
            'expectedVersion'
          >)
        : DEFAULT_QUOTATION_SETTINGS),
      version: record?.version ?? 0,
      configured: Boolean(record),
    };
  }
  async saveSettings(dto: SaveQuotationSettingsDto, actorId: string) {
    const { expectedVersion, ...values } = dto;
    return this.transaction(async (tx) => {
      await this.sales(tx, actorId);
      const previous = await tx.quotationSettings.findUnique({
        where: { id: 'default' },
      });
      if ((previous?.version ?? 0) !== expectedVersion)
        throw new ConflictException(
          'Common quotation details changed. Reopen settings to load the latest details.',
        );
      const record = previous
        ? await tx.quotationSettings.update({
            where: { id: 'default' },
            data: { values, version: { increment: 1 }, updatedById: actorId },
          })
        : await tx.quotationSettings.create({
            data: { id: 'default', values, version: 1, updatedById: actorId },
          });
      await tx.auditLog.create({
        data: {
          userId: actorId,
          action: 'QUOTATION_SETTINGS_UPDATED',
          entity: 'QuotationSettings',
          entityId: 'default',
          metadata: { version: record.version },
        },
      });
      return { ...values, version: record.version, configured: true };
    });
  }
  /**
   * Photo URLs for the car behind a quotation request, most relevant first:
   * the selected colour from the listing, then the matched exterior colour,
   * then any other manufacturer colour, then a gallery image.
   */
  private async vehiclePhotoUrls(
    snapshot: Record<string, unknown>,
  ): Promise<string[]> {
    const stored =
      typeof snapshot.imageUrl === 'string' ? snapshot.imageUrl : '';
    const vehicleId = typeof snapshot.id === 'string' ? snapshot.id : '';
    const slug = typeof snapshot.slug === 'string' ? snapshot.slug : '';
    const vehicle = vehicleId || slug
      ? await this.db.vehicle.findFirst({
          where: {
            OR: [
              ...(vehicleId ? [{ id: vehicleId }] : []),
              ...(slug ? [{ slug }] : []),
            ],
          },
          select: {
            exteriorColor: true,
            images: {
              orderBy: [{ isPrimary: 'desc' }, { order: 'asc' }],
              take: 1,
              select: { url: true },
            },
            colours: {
              orderBy: { sortOrder: 'asc' },
              select: { id: true, name: true, renderingParameters: true },
            },
          },
        })
      : null;
    const photo = (colour?: {
      renderingParameters: Prisma.JsonValue | null;
    }) => {
      const value = (
        colour?.renderingParameters as { imageUrl?: unknown } | null
      )?.imageUrl;
      return typeof value === 'string' && /^https:\/\//i.test(value)
        ? value
        : '';
    };
    const colourName = String(snapshot.colour ?? '').toLowerCase();
    const colourId = String(snapshot.colourId ?? '');
    const colours = vehicle?.colours ?? [];
    const chosen =
      colours.find((colour) => colour.id === colourId) ??
      colours.find((colour) => colour.name.toLowerCase() === colourName) ??
      colours.find(
        (colour) =>
          !!vehicle &&
          colour.name.toLowerCase() === vehicle.exteriorColor.toLowerCase(),
      );
    return [
      stored,
      photo(chosen),
      ...colours.map(photo),
      vehicle?.images[0]?.url ?? '',
    ].filter((url, index, all) => !!url && all.indexOf(url) === index);
  }

  private async vehiclePhotoDataUrl(
    snapshot: Record<string, unknown>,
  ): Promise<string | undefined> {
    const stored =
      typeof snapshot.imageUrl === 'string' ? snapshot.imageUrl : '';
    if (/^data:image\/(png|jpeg);base64,/.test(stored)) return stored;
    for (const url of (await this.vehiclePhotoUrls(snapshot)).slice(0, 4))
      if (/^https:\/\//i.test(url)) {
        const inline = await inlineVehiclePhoto(url);
        if (inline) return inline;
      }
    return undefined;
  }

  private async transaction<T>(
    operation: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    for (let attempt = 0; attempt < 3; attempt++)
      try {
        return await this.db.$transaction(operation, {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        });
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          ['P2034', 'P2002'].includes(error.code)
        ) {
          if (attempt < 2) continue;
          throw new ConflictException(
            'Quotation changed; refresh and try again',
          );
        }
        throw error;
      }
    throw new ConflictException('Quotation changed');
  }
  private async sales(tx: Prisma.TransactionClient, actorId: string) {
    const user = await tx.user.findUnique({
      where: { id: actorId },
      select: { status: true, role: true },
    });
    if (!user || user.status !== 'ACTIVE' || !SALES_ROLES.includes(user.role))
      throw new ForbiddenException();
  }
  async create(dto: CreateQuotationDto) {
    const requestKey = dto.requestKey.toLowerCase();
    const phone = dto.phone.replace(/^\+91[ -]?/, '');
    const email = dto.email.toLowerCase();
    const inputHash = hash(
      JSON.stringify({
        vehicleSlug: dto.vehicleSlug,
        colourId: dto.colourId ?? null,
        registrationState: dto.registrationState ?? null,
        phone,
        email,
        consent: true,
      }),
    );
    const request = await this.transaction(async (tx) => {
      const previous = await tx.quotationRequest.findUnique({
        where: { requestKey },
      });
      if (previous) {
        if (previous.inputHash !== inputHash)
          throw new ConflictException(
            'Request key already used; start a new request',
          );
        return previous;
      }
      const vehicle = await tx.vehicle.findFirst({
        where: { slug: dto.vehicleSlug, ...PUBLIC_VEHICLE_VISIBILITY },
        include: { brand: true, model: true, colours: true },
      });
      if (!vehicle)
        throw new NotFoundException('This car is no longer available');
      const colour = dto.colourId
        ? vehicle.colours.find((c) => c.id === dto.colourId)
        : undefined;
      if (dto.colourId && !colour)
        throw new BadRequestException('Select a colour available for this car');
      const bucket = new Date(Math.floor(Date.now() / 3600000) * 3600000);
      for (const contact of ['phone:' + phone, 'email:' + email]) {
        const key = hash(contact) + ':' + bucket.toISOString();
        const quota = await tx.quotationThrottle.upsert({
          where: { key },
          create: { key, bucket, count: 1 },
          update: { count: { increment: 1 } },
        });
        if (quota.count > 5)
          throw new HttpException(
            'Too many quotation requests. Please try again in an hour.',
            429,
          );
      }
      await tx.quotationThrottle.deleteMany({
        where: { bucket: { lt: new Date(bucket.getTime() - 24 * 3600000) } },
      });
      return tx.quotationRequest.create({
        data: {
          requestKey,
          inputHash,
          phone,
          email,
          registrationState: dto.registrationState ?? null,
          vehicleSnapshot: {
            id: vehicle.id,
            slug: vehicle.slug,
            title: `${vehicle.year} ${vehicle.brand.name} ${vehicle.model.name}`,
            brandName: vehicle.brand.name,
            modelName: vehicle.model.name,
            year: vehicle.year,
            variant: vehicle.variant ?? '',
            colour: colour?.name ?? '',
            colourId: colour?.id ?? null,
          },
        },
      });
    });
    return {
      reference: request.id,
      message: 'Our team will contact you soon.',
    };
  }
  async vehicleOptions(query: QuotationVehicleSearchDto) {
    const q = (query.q ?? '').trim();
    const vehicles = await this.db.vehicle.findMany({
      where: q
        ? {
            OR: [
              { slug: { contains: q, mode: 'insensitive' } },
              { variant: { contains: q, mode: 'insensitive' } },
              { brand: { name: { contains: q, mode: 'insensitive' } } },
              { model: { name: { contains: q, mode: 'insensitive' } } },
            ],
          }
        : {},
      orderBy: { createdAt: 'desc' },
      take: 12,
      select: {
        id: true,
        slug: true,
        variant: true,
        status: true,
        publicationStatus: true,
        brand: { select: { name: true } },
        model: { select: { name: true } },
        colours: {
          orderBy: { sortOrder: 'asc' },
          select: { id: true, name: true },
        },
      },
    });
    return vehicles.map((vehicle) => ({
      id: vehicle.id,
      slug: vehicle.slug,
      title: `${vehicle.brand.name} ${vehicle.model.name}`,
      variant: vehicle.variant ?? '',
      live:
        vehicle.status === 'AVAILABLE' &&
        vehicle.publicationStatus === 'PUBLISHED',
      colours: vehicle.colours,
    }));
  }
  /**
   * Walk-in / phone customer: staff record the enquiry themselves, then price
   * it through the same review drawer as website requests. No public throttle
   * applies because a signed-in sales user is accountable for the entry.
   */
  async createManual(dto: CreateManualQuotationDto, actorId: string) {
    const phone = dto.phone.replace(/^\+91[ -]?/, '');
    const email = dto.email.toLowerCase();
    return this.transaction(async (tx) => {
      await this.sales(tx, actorId);
      const vehicle = await tx.vehicle.findFirst({
        where: { slug: dto.vehicleSlug },
        include: { brand: true, model: true, colours: true },
      });
      if (!vehicle)
        throw new NotFoundException('This car is not in the inventory');
      const colour = dto.colourId
        ? vehicle.colours.find((c) => c.id === dto.colourId)
        : undefined;
      if (dto.colourId && !colour)
        throw new BadRequestException('Select a colour available for this car');
      const request = await tx.quotationRequest.create({
        data: {
          requestKey: randomUUID(),
          inputHash: hash(
            JSON.stringify({
              manual: true,
              vehicleSlug: dto.vehicleSlug,
              colourId: dto.colourId ?? null,
              registrationState: dto.registrationState ?? null,
              phone,
              email,
              actorId,
            }),
          ),
          phone,
          email,
          registrationState: dto.registrationState ?? null,
          vehicleSnapshot: {
            id: vehicle.id,
            slug: vehicle.slug,
            title: `${vehicle.year} ${vehicle.brand.name} ${vehicle.model.name}`,
            brandName: vehicle.brand.name,
            modelName: vehicle.model.name,
            year: vehicle.year,
            variant: vehicle.variant ?? '',
            colour: colour?.name ?? '',
            colourId: colour?.id ?? null,
          },
        },
      });
      await tx.auditLog.create({
        data: {
          userId: actorId,
          action: 'QUOTATION_CREATED_MANUAL',
          entity: 'QuotationRequest',
          entityId: request.id,
          metadata: { vehicleSlug: dto.vehicleSlug },
        },
      });
      return request;
    });
  }
  async list(query: QuotationPageDto) {
    const where = query.status ? { status: query.status } : {};
    const [items, total] = await this.db.$transaction([
      this.db.quotationRequest.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          revisions: {
            select: revisionFields,
            orderBy: { number: 'desc' },
            take: 1,
          },
        },
      }),
      this.db.quotationRequest.count({ where }),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }
  async detail(id: string) {
    const result = await this.db.quotationRequest.findUnique({
      where: { id },
      include: {
        revisions: { select: revisionFields, orderBy: { number: 'desc' } },
      },
    });
    if (!result) throw new NotFoundException('Quotation request not found');
    // The admin preview shows the photo that will be used when no upload is
    // supplied; it comes from the car's selected colour on the listing.
    let vehicleImageUrl: string | null = null;
    try {
      vehicleImageUrl =
        (
          await this.vehiclePhotoUrls(
            result.vehicleSnapshot as Record<string, unknown>,
          )
        ).find((url) => /^https:\/\//i.test(url)) ?? null;
    } catch {
      vehicleImageUrl = null;
    }
    return { ...result, vehicleImageUrl };
  }
  async status(id: string, dto: QuotationStatusDto, actorId: string) {
    return this.transaction(async (tx) => {
      await this.sales(tx, actorId);
      if (
        !(await tx.quotationRequest.findUnique({
          where: { id },
          select: { id: true },
        }))
      )
        throw new NotFoundException('Quotation request not found');
      const result = await tx.quotationRequest.updateMany({
        where: { id, version: dto.expectedVersion },
        data: { status: dto.status, version: { increment: 1 } },
      });
      if (result.count !== 1)
        throw new ConflictException('Request changed; refresh before updating');
      await tx.auditLog.create({
        data: {
          userId: actorId,
          entity: 'QuotationRequest',
          entityId: id,
          action: 'QUOTATION_STATUS_CHANGED',
          metadata: { status: dto.status },
        },
      });
      return tx.quotationRequest.findUniqueOrThrow({ where: { id } });
    });
  }
  /**
   * Delete a quotation request and the revisions under it.
   *
   * Revisions are Restrict-linked to the request, so they go first and both
   * go together: a half-deleted quotation would leave revisions pointing at
   * a request that no longer exists. Issued PDFs already downloaded are not
   * affected — they live outside the database.
   */
  async remove(id: string, actorId: string) {
    return this.transaction(async (tx) => {
      await this.sales(tx, actorId);

      const existing = await tx.quotationRequest.findUnique({
        where: { id },
        select: { id: true, requestKey: true },
      });
      if (!existing) throw new NotFoundException('Quotation request not found');

      const revisions = await tx.quotationRevision.deleteMany({ where: { requestId: id } });
      await tx.quotationRequest.delete({ where: { id } });
      await tx.auditLog.create({
        data: {
          userId: actorId,
          entity: 'QuotationRequest',
          entityId: id,
          action: 'QUOTATION_DELETED',
          metadata: { requestKey: existing.requestKey, revisions: revisions.count },
        },
      });

      return { deleted: true };
    });
  }

  async removeMany(ids: string[], actorId: string) {
    const result: { deleted: number; failed: { id: string; reason: string }[] } = {
      deleted: 0,
      failed: [],
    };
    for (const id of ids) {
      try {
        await this.remove(id, actorId);
        result.deleted += 1;
      } catch (error) {
        // Only this service's own wording is fit to show; anything else is
        // an internal failure and its text belongs in the log.
        const ours = error instanceof HttpException;
        result.failed.push({
          id,
          reason: ours && error instanceof Error ? error.message : 'Could not delete this quotation.',
        });
      }
    }
    return result;
  }

  async prepare(id: string, dto: CreateQuotationRevisionDto, actorId: string) {
    if (dto.reviewed !== true)
      throw new BadRequestException(
        'Review and confirm the quotation before creating a PDF',
      );
    const totals = quotationTotal(dto.items);
    if (dto.validUntil < new Date().toISOString().slice(0, 10))
      throw new BadRequestException('Validity cannot be in the past');
    const request = await this.detail(id);
    if (request.version !== dto.expectedVersion)
      throw new ConflictException('Request changed; refresh before preparing');
    const number = (request.revisions[0]?.number ?? 0) + 1;
    const { expectedVersion, reviewed, ...fields } = dto;
    // An uploaded photo wins; otherwise use the selected colour photo from the
    // car's own listing so the quote hero is never blank for a car we have
    // photos for.
    let vehicleImageDataUrl = '';
    if (dto.vehicleImageDataUrl)
      vehicleImageDataUrl = await normalizeQuotationImage(
        dto.vehicleImageDataUrl,
      );
    else {
      const auto = await this.vehiclePhotoDataUrl(
        request.vehicleSnapshot as Record<string, unknown>,
      );
      if (auto)
        vehicleImageDataUrl = await normalizeQuotationImage(auto);
    }
    const snapshot: QuoteSnapshot = {
      ...fields,
      ...totals,
      templateVersion: 5,
      currency: 'INR',
      reference: 'Q-' + id.toUpperCase(),
      number,
      issuedAt: new Date().toISOString(),
      vehicle: request.vehicleSnapshot as unknown as QuoteSnapshot['vehicle'],
      phone: request.phone,
      email: request.email,
      registrationState: request.registrationState ?? undefined,
      vehicleImageDataUrl,
    };
    const pdf = await renderQuotation(snapshot);
    const revisionId = randomUUID();
    return this.transaction(async (tx) => {
      await this.sales(tx, actorId);
      const changed = await tx.quotationRequest.updateMany({
        where: { id, version: expectedVersion },
        data: { version: { increment: 1 } },
      });
      if (changed.count !== 1)
        throw new ConflictException(
          'Request changed; refresh before preparing',
        );
      const revision = await tx.quotationRevision.create({
        data: {
          id: revisionId,
          requestId: id,
          number,
          snapshot: JSON.parse(JSON.stringify(snapshot)),
          totalPaise: totals.totalPaise,
          pdf,
          sha256: hash(pdf),
          createdById: actorId,
        },
        select: revisionFields,
      });
      await tx.auditLog.create({
        data: {
          userId: actorId,
          entity: 'QuotationRequest',
          entityId: id,
          action: 'QUOTATION_REVIEWED',
          metadata: { revisionId, number },
        },
      });
      return { revision, version: expectedVersion + 1 };
    });
  }
  async download(requestId: string, id: string) {
    const revision = await this.db.quotationRevision.findFirst({
      where: { id, requestId },
      select: { pdf: true, sha256: true, number: true },
    });
    if (!revision) throw new NotFoundException('Quotation revision not found');
    if (hash(revision.pdf) !== revision.sha256)
      throw new ServiceUnavailableException(
        'Quotation document could not be verified',
      );
    return revision;
  }
  async downloadXlsx(requestId: string, id: string) {
    const revision = await this.db.quotationRevision.findFirst({
      where: { id, requestId },
      select: { number: true, snapshot: true },
    });
    if (!revision) throw new NotFoundException('Quotation revision not found');
    // The XLSX is generated on demand from the immutable revision snapshot,
    // so it always matches the numbers on the stored PDF.
    const xlsx = await renderQuotationXlsx(
      revision.snapshot as unknown as QuoteSnapshot,
    );
    return { number: revision.number, xlsx };
  }
}
