import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { INVENTORY_ROLES } from '../../common/auth-roles';
import {
  normalizeBrandName,
  SaveVehicleBrandSelectionDto,
} from './vehicle-brand-selection';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { CreateModelDto } from './dto/create-model.dto';
import { PUBLIC_VEHICLE_VISIBILITY } from '../../common/public-vehicle-visibility';

@Injectable()
export class BrandsService {
  constructor(private prisma: PrismaService) {}
  async vehicleSelection() {
    const [selection, brands] = await Promise.all([
      this.prisma.vehicleBrandSelection.findUnique({
        where: { id: 'default' },
      }),
      this.prisma.brand.findMany({
        select: { name: true },
        orderBy: { name: 'asc' },
      }),
    ]);
    return {
      brandNames: selection?.brandNames ?? [],
      version: selection?.version ?? 0,
      availableBrandNames: brands.map((brand) => brand.name),
    };
  }
  async saveVehicleSelection(
    dto: SaveVehicleBrandSelectionDto,
    actorId: string,
  ) {
    const names = dto.brandNames.map(normalizeBrandName);
    if (
      names.some((name) => !name) ||
      new Set(names.map((name) => name.toLowerCase())).size !== names.length
    )
      throw new BadRequestException('Select distinct, non-empty brand names.');
    const brandNames = names.sort((a, b) => a.localeCompare(b));
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await this.prisma.$transaction(
          async (tx) => {
            const actor = await tx.user.findUnique({
              where: { id: actorId },
              select: { status: true, role: true },
            });
            if (
              !actor ||
              actor.status !== 'ACTIVE' ||
              !INVENTORY_ROLES.includes(actor.role)
            )
              throw new ForbiddenException();
            const current = await tx.vehicleBrandSelection.findUnique({
              where: { id: 'default' },
            });
            if ((current?.version ?? 0) !== dto.expectedVersion)
              throw new ConflictException(
                'Allowed brands changed. Reopen the selection to load the latest list.',
              );
            const saved = current
              ? await tx.vehicleBrandSelection.update({
                  where: { id: 'default' },
                  data: {
                    brandNames,
                    version: { increment: 1 },
                    updatedById: actorId,
                  },
                })
              : await tx.vehicleBrandSelection.create({
                  data: {
                    id: 'default',
                    brandNames,
                    version: 1,
                    updatedById: actorId,
                  },
                });
            await tx.auditLog.create({
              data: {
                userId: actorId,
                action: 'VEHICLE_BRANDS_SELECTED',
                entity: 'VehicleBrandSelection',
                entityId: 'default',
                metadata: { version: saved.version, count: brandNames.length },
              },
            });
            return { brandNames: saved.brandNames, version: saved.version };
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          ['P2034', 'P2002'].includes(error.code)
        ) {
          if (attempt < 2) continue;
          throw new ConflictException(
            'Allowed brands changed. Reopen the selection.',
          );
        }
        throw error;
      }
    }
    throw new ConflictException('Allowed brands changed.');
  }

  async findAll() {
    return this.prisma.brand.findMany({
      include: {
        _count: {
          select: {
            models: true,
            vehicles: { where: PUBLIC_VEHICLE_VISIBILITY },
          },
        },
        models: {
          select: { id: true, name: true, slug: true },
          orderBy: { name: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const brand = await this.prisma.brand.findUnique({
      where: { id },
      include: {
        models: { orderBy: { name: 'asc' } },
        vehicles: {
          where: PUBLIC_VEHICLE_VISIBILITY,
          select: {
            id: true,
            brand: { select: { name: true } },
            model: { select: { name: true } },
            variant: true,
            year: true,
            price: true,
            slug: true,
            status: true,
          },
        },
      },
    });

    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    return brand;
  }

  async create(dto: CreateBrandDto) {
    try {
      return await this.prisma.brand.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        logoUrl: dto.logoUrl,
        active: dto.active ?? true,
      },
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        throw new ConflictException('This brand already exists. Choose it in the allowed brands selection.');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateBrandDto) {
    const brand = await this.prisma.brand.findUnique({ where: { id } });
    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    return this.prisma.brand.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    const brand = await this.prisma.brand.findUnique({
      where: { id },
      include: { _count: { select: { vehicles: true } } },
    });

    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    if (brand._count.vehicles > 0) {
      throw new Error('Cannot delete brand with existing vehicles');
    }

    return this.prisma.brand.delete({ where: { id } });
  }

  async createModel(brandId: string, dto: CreateModelDto) {
    const brand = await this.prisma.brand.findUnique({
      where: { id: brandId },
    });
    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    return this.prisma.model.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        bodyStyle: dto.bodyStyle,
        brand: { connect: { id: brandId } },
      },
    });
  }

  async removeModel(modelId: string) {
    return this.prisma.model.delete({ where: { id: modelId } });
  }
}
