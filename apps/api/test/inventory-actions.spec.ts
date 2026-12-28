import { ConflictException, NotFoundException } from '@nestjs/common';
import { BrandsService } from '../src/modules/brands/brands.service';
import { VehiclesService } from '../src/modules/vehicles/vehicles.service';

describe('Inventory actions', () => {
  it('reports duplicate brands as a usable conflict', async () => {
    const db: any = {
      brand: { create: jest.fn().mockRejectedValue({ code: 'P2002' }) },
    };
    await expect(
      new BrandsService(db).create({ name: 'Toyota', slug: 'toyota' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
  function database(error?: { code: string }) {
    return {
      vehicle: {
        findUnique: jest.fn().mockResolvedValue({ id: 'car' }),
        delete: error
          ? jest.fn().mockRejectedValue(error)
          : jest.fn().mockResolvedValue({}),
      },
      assetGenerationJob: { count: jest.fn().mockResolvedValue(0) },
    };
  }
  it('deletes an idle car through the existing endpoint service', async () => {
    const db = database();
    await expect(new VehiclesService(db as any).remove('car')).resolves.toEqual(
      { deleted: true },
    );
    expect(db.vehicle.delete).toHaveBeenCalledWith({ where: { id: 'car' } });
  });
  it('preserves a car while a job is running', async () => {
    const db = database();
    db.assetGenerationJob.count.mockResolvedValue(1);
    await expect(new VehiclesService(db as any).remove('car')).rejects.toThrow(
      'processing in progress',
    );
    expect(db.vehicle.delete).not.toHaveBeenCalled();
  });
  it('gives actionable advice when customer records prevent deletion', async () => {
    await expect(
      new VehiclesService(database({ code: 'P2003' }) as any).remove('car'),
    ).rejects.toThrow('Unpublish');
  });
  it('handles another staff member deleting the car first', async () => {
    await expect(
      new VehiclesService(database({ code: 'P2025' }) as any).remove('car'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
