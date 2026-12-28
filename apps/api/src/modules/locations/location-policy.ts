import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

export async function requireActiveLocations(
  db: Pick<Prisma.TransactionClient, 'location'>,
  ids: string[],
) {
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > 50 ||
    ids.some((id) => typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(id)) ||
    new Set(ids).size !== ids.length
  ) {
    throw new BadRequestException('Choose one or more distinct locations.');
  }
  const found = await db.location.count({
    where: { id: { in: ids }, active: true },
  });
  if (found !== ids.length)
    throw new BadRequestException(
      'A selected location is inactive or unavailable. Reload the location list.',
    );
  return ids.map((id) => ({ id }));
}

export function publicVehicleLocations(vehicle: {
  locations?: Array<{ id: string; name: string; city: string }>;
  location?: { id: string; name: string; city: string; active: boolean } | null;
}) {
  const locations = [
    ...(vehicle.locations ?? []),
    ...(vehicle.location?.active ? [vehicle.location] : []),
  ];
  return [
    ...new Map(
      locations.map(({ id, name, city }) => [id, { id, name, city }]),
    ).values(),
  ];
}
