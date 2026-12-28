import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { INVENTORY_ROLES } from '../../common/auth-roles';
import { AssignVehicleLocationsDto, SaveLocationDto } from './locations.dto';
import { requireActiveLocations } from './location-policy';

@Injectable()
export class LocationsService {
  constructor(private readonly db: PrismaService) {}
  listPublic() {
    return this.db.location.findMany({
      where: { active: true },
      select: { id: true, name: true, city: true },
      orderBy: { name: 'asc' },
    });
  }
  listAdmin() {
    return this.db.location.findMany({
      select: {
        id: true,
        name: true,
        city: true,
        address: true,
        state: true,
        active: true,
        version: true,
      },
      orderBy: { name: 'asc' },
    });
  }
  async assign(id: string, dto: AssignVehicleLocationsDto, actor: string) {
    try {
      return await this.db.$transaction(
        async (tx) => {
          const user = await tx.user.findUnique({ where: { id: actor } });
          if (
            !user ||
            user.status !== 'ACTIVE' ||
            !(INVENTORY_ROLES as readonly string[]).includes(user.role)
          )
            throw new ForbiddenException();
          const vehicle = await tx.vehicle.findUnique({
            where: { id },
            include: { locations: { select: { id: true } } },
          });
          if (!vehicle) throw new NotFoundException('Car not found');
          if (
            vehicle.locations
              .map((location) => location.id)
              .sort()
              .join(',') !== [...dto.expectedLocationIds].sort().join(',')
          )
            throw new ConflictException(
              'Car locations changed. Reload before saving.',
            );
          const locations = await requireActiveLocations(tx, dto.locationIds);
          await tx.vehicle.update({
            where: { id },
            data: {
              locationId: dto.locationIds[0],
              locations: { set: locations },
            },
          });
          await tx.auditLog.create({
            data: {
              userId: actor,
              action: 'VEHICLE_LOCATIONS_UPDATED',
              entity: 'Vehicle',
              entityId: id,
              metadata: { locationIds: dto.locationIds },
            },
          });
          return { saved: true };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if ((error as { code?: string }).code === 'P2034')
        throw new ConflictException(
          'Car locations changed. Reload before saving.',
        );
      throw error;
    }
  }
  async save(dto: SaveLocationDto, actor: string, id?: string) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await this.db.$transaction(
          async (tx) => {
            const user = await tx.user.findUnique({ where: { id: actor } });
            if (
              !user ||
              user.status !== 'ACTIVE' ||
              !(INVENTORY_ROLES as readonly string[]).includes(user.role)
            )
              throw new ForbiddenException();
            const existing = id
              ? await tx.location.findUnique({ where: { id } })
              : null;
            if (id && !existing)
              throw new NotFoundException('Location not found');
            if ((existing?.version ?? 0) !== dto.expectedVersion)
              throw new ConflictException(
                'Location changed. Reload before saving.',
              );
            const duplicate = await tx.location.findFirst({
              where: {
                name: { equals: dto.name, mode: 'insensitive' },
                ...(id ? { id: { not: id } } : {}),
              },
            });
            if (duplicate)
              throw new ConflictException(
                'A location with this name already exists.',
              );
            const values = {
              name: dto.name,
              city: dto.city,
              address: dto.address,
              state: dto.state,
              active: dto.active,
            };
            const saved = id
              ? await tx.location.update({
                  where: { id },
                  data: { ...values, version: { increment: 1 } },
                })
              : await tx.location.create({
                  data: { ...values, country: 'IN', timezone: 'Asia/Kolkata' },
                });
            await tx.auditLog.create({
              data: {
                userId: actor,
                action: id ? 'LOCATION_UPDATED' : 'LOCATION_CREATED',
                entity: 'Location',
                entityId: saved.id,
                metadata: { version: saved.version, active: saved.active },
              },
            });
            return { id: saved.id, ...values, version: saved.version };
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );
      } catch (error) {
        if ((error as { code?: string }).code === 'P2034') {
          if (attempt < 2) continue;
          throw new ConflictException(
            'Locations changed. Reload before saving.',
          );
        }
        throw error;
      }
    }
  }
}
