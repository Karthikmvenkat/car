import { ConflictException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { requireSelectedVehicleBrand } from '../brands/vehicle-brand-selection';
import { requireActiveLocations } from '../locations/location-policy';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { SearchVehiclesDto } from './dto/search-vehicles.dto';
import { PUBLIC_VEHICLE_VISIBILITY } from '../../common/public-vehicle-visibility';

@Injectable()
export class VehiclesService {
  constructor(private prisma: PrismaService) {}

  async search(dto: SearchVehiclesDto) {
    const {
      page = 1,
      limit = 12,
      make,
      model,
      bodyStyle,
      fuelType,
      transmission,
      condition,
      minPrice,
      maxPrice,
      minYear,
      maxYear,
      sort = 'newest',
    } = dto;

    const where: any = { ...PUBLIC_VEHICLE_VISIBILITY };

    // Staff inventory uses guarded /vehicles/all; public flags cannot relax visibility.
    if (make) where.brand = { slug: make };
    if (model) where.model = { slug: model };
    if (bodyStyle) where.bodyStyle = bodyStyle;
    if (fuelType) where.fuelType = fuelType;
    if (transmission) where.transmission = transmission;
    if (condition) where.condition = condition;
    if (minPrice) where.price = { ...where.price, gte: minPrice };
    if (maxPrice) where.price = { ...where.price, lte: maxPrice };
    if (minYear) where.year = { ...where.year, gte: minYear };
    if (maxYear) where.year = { ...where.year, lte: maxYear };

    const orderBy: any = {};
    switch (sort) {
      case 'price-asc':
        orderBy.price = 'asc';
        break;
      case 'price-desc':
        orderBy.price = 'desc';
        break;
      case 'year-desc':
        orderBy.year = 'desc';
        break;
      case 'year-asc':
        orderBy.year = 'asc';
        break;
      case 'mileage-asc':
        orderBy.mileage = 'asc';
        break;
      case 'newest':
      default:
        orderBy.createdAt = 'desc';
        break;
    }

    const [vehicles, total] = await Promise.all([
      this.prisma.vehicle.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          brand: true,
          model: true,
          images: { where: { isPrimary: true }, take: 1 },
          location: true,
        },
      }),
      this.prisma.vehicle.count({ where }),
    ]);

    return {
      vehicles,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findAll() {
    const vehicles = await this.prisma.vehicle.findMany({
      include: {
        brand: true,
        model: true,
        images: { orderBy: { order: 'asc' }, take: 1 },
        location: true,
        // Who put this car here. Null means the Master Admin did.
        vendor: { select: { id: true, businessName: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // How much stock each vendor has standing, counted once rather than per
    // row, so the inventory can show "3 of 12 from this vendor" without a
    // query for every line.
    const grouped = await this.prisma.vehicle.groupBy({
      by: ['vendorId'],
      where: { vendorId: { not: null } },
      _count: { _all: true },
    });
    const stock = new Map(grouped.map((row) => [row.vendorId, row._count._all]));

    return vehicles.map((vehicle) => ({
      ...vehicle,
      vendorStockCount: vehicle.vendorId ? stock.get(vehicle.vendorId) ?? 0 : null,
    }));
  }

  async findBySlug(slug: string) {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { slug, ...PUBLIC_VEHICLE_VISIBILITY },
      include: {
        brand: true,
        model: true,
        images: { orderBy: { order: 'asc' } },
        features: true,
        location: true,
      },
    });

    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    return vehicle;
  }

  async create(dto: CreateVehicleDto) {
    const brand = await this.prisma.brand.findUnique({ where: { slug: dto.brandSlug }, select: { name: true } });
    if (!brand) throw new NotFoundException('Brand not found');
    await requireSelectedVehicleBrand(this.prisma, brand.name);
    const model = await this.prisma.model.findFirst({
      where: { slug: dto.modelSlug, brand: { slug: dto.brandSlug } },
      select: { id: true, brandId: true },
    });
    if (!model) throw new NotFoundException('Model not found for this brand');
    if (dto.locationId) await requireActiveLocations(this.prisma, [dto.locationId]);
    const slug = `${dto.year}-${dto.brandSlug}-${dto.modelSlug}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    return this.prisma.vehicle.create({
      data: {
        // Created through the admin vehicles API, one car at a time.
        entryMethod: 'MANUAL',
        slug,
        year: dto.year,
        condition: dto.condition ?? 'NEW',
        variant: dto.variant,
        price: dto.price,
        currency: dto.currency ?? 'INR',
        mileage: dto.mileage ?? 0,
        fuelType: dto.fuelType ?? 'Petrol',
        transmission: dto.transmission ?? 'Manual',
        drivetrain: dto.drivetrain,
        bodyStyle: dto.bodyStyle ?? 'SUV',
        exteriorColor: dto.exteriorColor ?? 'Black',
        interiorColor: dto.interiorColor,
        description: dto.description,
        status: dto.status === 'AVAILABLE' ? 'AVAILABLE' : 'DRAFT',
        featured: dto.featured ?? false,
        brand: { connect: { id: model.brandId } },
        model: { connect: { id: model.id } },
        location: dto.locationId ? { connect: { id: dto.locationId } } : undefined,
        locations: dto.locationId ? { connect: [{ id: dto.locationId }] } : undefined,
        images: dto.images
          ? {
              create: dto.images.map((img, i) => ({
                url: img.url,
                alt: img.alt || '',
                order: i,
                isPrimary: i === 0,
              })),
            }
          : undefined,
        publishedAt: dto.status === 'AVAILABLE' ? new Date() : undefined,
      },
      include: { brand: true, model: true, images: true },
    });
  }

  async update(id: string, dto: UpdateVehicleDto) {
    const vehicle = await this.prisma.vehicle.findUnique({ where: { id } });
    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    const updateData: any = { ...dto };
    if (dto.locationId) {
      await requireActiveLocations(this.prisma, [dto.locationId]);
      updateData.locations = { set: [{ id: dto.locationId }] };
    }

    // Handle brand/model slug connections
    if (dto.brandSlug || dto.modelSlug) {
      const currentModel = dto.modelSlug ? null : await this.prisma.model.findUnique({ where: { id: vehicle.modelId } });
      const model = await this.prisma.model.findFirst({
        where: {
          slug: dto.modelSlug ?? currentModel?.slug,
          ...(dto.brandSlug ? { brand: { slug: dto.brandSlug } } : { brandId: vehicle.brandId }),
        },
        select: { id: true, brandId: true },
      });
      if (!model) throw new NotFoundException('Model not found for this brand');
      updateData.brand = { connect: { id: model.brandId } };
      updateData.model = { connect: { id: model.id } };
      delete updateData.brandSlug;
      delete updateData.modelSlug;
    }

    // Track publish date
    if (dto.status === 'AVAILABLE' && vehicle.status !== 'AVAILABLE') {
      updateData.publishedAt = new Date();
    }

    return this.prisma.vehicle.update({
      where: { id },
      data: updateData,
      include: { brand: true, model: true, images: { orderBy: { order: 'asc' } } },
    });
  }

  async remove(id: string) {
    const vehicle = await this.prisma.vehicle.findUnique({ where: { id } });
    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    const running = await this.prisma.assetGenerationJob.count({ where: { vehicleId: id, jobStatus: 'RUNNING' } });
    if (running) throw new ConflictException('This car has processing in progress. Cancel the job and wait for it to finish before deleting.');
    try {
      await this.prisma.vehicle.delete({ where: { id } });
    } catch (error) {
      const code = (error as { code?: string }).code;
      const text = error instanceof Error ? error.message : '';

      // Postgres raises 23001 (restrict_violation) when a RESTRICT foreign key
      // blocks the delete, and Prisma does not always map that to P2003 — it
      // surfaces as an unmapped error whose message is a wall of connector
      // internals. Matching the text as well as the code is what keeps that
      // wall from reaching an admin's screen.
      const blockedByOtherRecords =
        code === 'P2003' || /foreign key constraint|restrict|23001/i.test(text);

      if (blockedByOtherRecords) {
        throw new ConflictException(await this.describeDeleteBlockers(id));
      }
      if (code === 'P2025') throw new NotFoundException('Vehicle not found');

      // Anything else is ours to fix, not the admin's to read.
      throw new InternalServerErrorException('Could not delete this car. Please try again, or contact support if it keeps happening.');
    }
    return { deleted: true };
  }

  /**
   * Which records are holding this car, in words an admin can act on.
   *
   * Counting is a courtesy: it makes the message say "3 customer enquiries"
   * instead of "customer records". If any count fails the wording simply
   * gets vaguer, because an advisory message must never be the reason an
   * admin sees an error about an error.
   */
  private async describeDeleteBlockers(id: string) {
    const countOf = async (model: { count: (args: unknown) => Promise<number> } | undefined) => {
      try {
        return (await model?.count({ where: { vehicleId: id } })) ?? 0;
      } catch {
        return 0;
      }
    };

    const [enquiries, bookings, quotations] = await Promise.all([
      countOf(this.prisma.enquiry as never),
      countOf(this.prisma.testDriveBooking as never),
      countOf(this.prisma.savedConfiguration as never),
    ]);

    const held: string[] = [];
    if (enquiries) held.push(`${enquiries} customer enquir${enquiries === 1 ? 'y' : 'ies'}`);
    if (bookings) held.push(`${bookings} test-drive booking${bookings === 1 ? '' : 's'}`);
    if (quotations) held.push(`${quotations} saved configuration${quotations === 1 ? '' : 's'}`);

    const what = held.length
      ? held.length === 1
        ? held[0]
        : `${held.slice(0, -1).join(', ')} and ${held[held.length - 1]}`
      : 'customer records';

    return `This car has ${what} attached, so deleting it would take those records with it. Unpublish it from Review to hide it from the website while keeping them.`;
  }

  async removeMany(ids: string[]) {
    const result: { deleted: number; failed: { id: string; reason: string }[] } = {
      deleted: 0,
      failed: [],
    };
    for (const id of ids) {
      try {
        await this.remove(id);
        result.deleted += 1;
      } catch (error) {
        // Only messages this service wrote are fit to show. Anything else is
        // an internal failure, and its text belongs in the log, not on screen.
        const ours = error instanceof ConflictException || error instanceof NotFoundException;
        result.failed.push({
          id,
          reason: ours && error instanceof Error ? error.message : 'Could not delete this car.',
        });
      }
    }
    return result;
  }

  async getFeatured() {
    return this.prisma.vehicle.findMany({
      where: { featured: true, ...PUBLIC_VEHICLE_VISIBILITY },
      take: 6,
      orderBy: { createdAt: 'desc' },
      include: {
        brand: true,
        model: true,
        images: { where: { isPrimary: true }, take: 1 },
      },
    });
  }
}
