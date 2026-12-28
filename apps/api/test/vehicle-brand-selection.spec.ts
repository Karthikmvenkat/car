import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  requireSelectedVehicleBrand,
  SaveVehicleBrandSelectionDto,
} from '../src/modules/brands/vehicle-brand-selection';
import { BrandsService } from '../src/modules/brands/brands.service';
import { VehiclesService } from '../src/modules/vehicles/vehicles.service';

describe('Allowed brands for new cars', () => {
  it.each([null, { brandNames: [] }, { brandNames: ['Hyundai'] }])(
    'fails closed when the requested brand is not selected: %j',
    async (selection) => {
      const db: any = {
        vehicleBrandSelection: {
          findUnique: jest.fn().mockResolvedValue(selection),
        },
      };
      await expect(requireSelectedVehicleBrand(db, 'Toyota')).rejects.toThrow(
        'not selected',
      );
    },
  );
  it('uses the saved canonical name after case and whitespace normalization', async () => {
    const db: any = {
      vehicleBrandSelection: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ brandNames: ['Maruti Suzuki'] }),
      },
    };
    await expect(
      requireSelectedVehicleBrand(db, '  MARUTI   suzuki '),
    ).resolves.toBe('Maruti Suzuki');
  });
  it.each([
    { expectedVersion: '0', brandNames: ['Toyota'] },
    { expectedVersion: 0, brandNames: [123] },
    { expectedVersion: 0, brandNames: ['x'.repeat(61)] },
    { expectedVersion: 0, brandNames: ['Toyota'], actorId: 'forbidden' },
  ])('rejects invalid or coerced selection input', async (input) => {
    const dto = plainToInstance(SaveVehicleBrandSelectionDto, input, {
      enableImplicitConversion: true,
    });
    expect(
      (await validate(dto, { whitelist: true, forbidNonWhitelisted: true }))
        .length,
    ).toBeGreaterThan(0);
  });
  it('rejects blank and case-insensitive duplicate names before persistence', async () => {
    const service = new BrandsService({} as any);
    for (const brandNames of [['Toyota', ' toyota '], ['   ']])
      await expect(
        service.saveVehicleSelection(
          { brandNames, expectedVersion: 0 },
          'actor',
        ),
      ).rejects.toThrow('distinct');
  });
  it('blocks legacy creates before any vehicle or brand insertion', async () => {
    const db: any = {
      vehicleBrandSelection: {
        findUnique: jest.fn().mockResolvedValue({ brandNames: [] }),
      },
      brand: {
        findUnique: jest.fn().mockResolvedValue({ name: 'Toyota' }),
        create: jest.fn(),
      },
      model: { findFirst: jest.fn() },
      vehicle: { create: jest.fn() },
    };
    await expect(
      new VehiclesService(db).create({ brandSlug: 'toyota' } as any),
    ).rejects.toThrow('not selected');
    expect(db.brand.create).not.toHaveBeenCalled();
    expect(db.model.findFirst).not.toHaveBeenCalled();
    expect(db.vehicle.create).not.toHaveBeenCalled();
  });
});
