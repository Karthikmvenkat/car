import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  AssignVehicleLocationsDto,
  SaveLocationDto,
} from '../src/modules/locations/locations.dto';
import {
  publicVehicleLocations,
  requireActiveLocations,
} from '../src/modules/locations/location-policy';
import { VehiclesService } from '../src/modules/vehicles/vehicles.service';

describe('Locations input and availability policy', () => {
  it('synchronizes a validated legacy primary location with the multiple-location relation', async () => {
    const db: any = {
      brand: { findUnique: async () => ({ name: 'Toyota' }) },
      model: { findFirst: async () => ({ id: 'model', brandId: 'brand' }) },
      vehicleBrandSelection: { findUnique: async () => ({ brandNames: ['Toyota'] }) },
      location: { count: jest.fn().mockResolvedValue(1) },
      vehicle: { create: jest.fn().mockResolvedValue({}) },
    };
    await new VehiclesService(db).create({ brandSlug: 'toyota', modelSlug: 'test', variant: 'Base', year: 2026, price: 1, locationId: 'city' });
    expect(db.vehicle.create.mock.calls[0][0].data.locations).toEqual({ connect: [{ id: 'city' }] });
    db.location.count.mockResolvedValue(0);
    await expect(new VehiclesService(db).create({ brandSlug: 'toyota', modelSlug: 'test', variant: 'Base', year: 2026, price: 1, locationId: 'inactive' })).rejects.toThrow('inactive or unavailable');
    expect(db.vehicle.create).toHaveBeenCalledTimes(1);
  });
  const valid = {
    name: 'Trichy',
    city: 'Trichy',
    state: '',
    address: '',
    active: true,
    expectedVersion: 0,
  };
  it.each([
    { name: '  ' },
    { name: 'bad\u0000name' },
    { active: 'false' },
    { expectedVersion: '0' },
    { city: null },
    { actorId: 'forged' },
  ])('rejects malformed/coerced location fields %j', async (patch) => {
    const dto = plainToInstance(
      SaveLocationDto,
      { ...valid, ...patch },
      { enableImplicitConversion: true },
    );
    expect(
      (await validate(dto, { whitelist: true, forbidNonWhitelisted: true }))
        .length,
    ).toBeGreaterThan(0);
  });
  it('normalizes names while retaining valid human-readable cities', async () => {
    const dto = plainToInstance(SaveLocationDto, {
      ...valid,
      name: '  Trichy   Central  ',
    });
    expect(await validate(dto)).toHaveLength(0);
    expect(dto.name).toBe('Trichy Central');
  });
  it.each(
    [[], ['x', 'x'], [1], [''], Array(51).fill('x')].map((ids) => ({ ids })),
  )('rejects invalid assignment lists %j', async ({ ids }) => {
    await expect(
      requireActiveLocations({ location: {} } as any, ids as string[]),
    ).rejects.toThrow();
  });
  it('refuses missing/inactive ids rather than silently dropping them', async () => {
    await expect(
      requireActiveLocations({ location: { count: async () => 1 } } as any, [
        'one',
        'two',
      ]),
    ).rejects.toThrow('inactive or unavailable');
  });
  it('uses every validated location', async () => {
    await expect(
      requireActiveLocations({ location: { count: async () => 2 } } as any, [
        'one',
        'two',
      ]),
    ).resolves.toEqual([{ id: 'one' }, { id: 'two' }]);
  });
  it('rejects scalar/duplicate location input and forged fields in assignment DTOs', async () => {
    for (const input of [
      { locationIds: 'one', expectedLocationIds: [] },
      { locationIds: ['one', 'one'], expectedLocationIds: [] },
      { locationIds: ['one'], expectedLocationIds: [], actor: 'forged' },
    ]) {
      expect(
        (
          await validate(
            plainToInstance(AssignVehicleLocationsDto, input, {
              enableImplicitConversion: true,
            }),
            { whitelist: true, forbidNonWhitelisted: true },
          )
        ).length,
      ).toBeGreaterThan(0);
    }
  });
  it('deduplicates legacy primary location and never exposes its private extra fields', () => {
    const city = { id: 'one', name: 'Trichy', city: 'Trichy' };
    expect(
      publicVehicleLocations({
        locations: [city],
        location: { ...city, active: true },
      }),
    ).toEqual([city]);
    expect(
      publicVehicleLocations({ location: { ...city, active: false } }),
    ).toEqual([]);
  });
});
