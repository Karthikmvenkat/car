import 'reflect-metadata';
import { PrismaClient } from '@prisma/client';
import { BrandsService } from '../../src/modules/brands/brands.service';
const { requireTestDatabaseUrl, requireOwnedSchema } = require('../../../../scripts/lib/test-database.cjs');
const url = requireTestDatabaseUrl(process.env.CAR_TEST_DATABASE_URL);
if (url.searchParams.get('schema') !== requireOwnedSchema(process.env.CAR_TEST_DATABASE_SCHEMA)) throw new Error('Owned schema required');
describe('Persistent selected brands', () => {
  const db = new PrismaClient({ datasources: { db: { url: url.toString() } } });
  const service = new BrandsService(db as any);
  beforeEach(async () => {
    await db.vehicleBrandSelection.deleteMany();
    await db.auditLog.deleteMany({ where: { userId: 'brand-selection-staff' } });
    await db.user.upsert({ where: { id: 'brand-selection-staff' }, create: { id: 'brand-selection-staff', name: 'Synthetic inventory staff', email: 'brand-selection@example.invalid', passwordHash: 'not-a-login', role: 'INVENTORY_MANAGER' }, update: { role: 'INVENTORY_MANAGER', status: 'ACTIVE' } });
  });
  afterAll(() => db.$disconnect());
  it('allows one concurrent save and persists the selected list without adding brand records', async () => {
    const count = await db.brand.count();
    const result = await Promise.allSettled(['Toyota', 'Hyundai'].map(name => service.saveVehicleSelection({ brandNames: [name], expectedVersion: 0 }, 'brand-selection-staff')));
    expect(result.filter(value=>value.status==='fulfilled')).toHaveLength(1);
    expect(result.filter(value=>value.status==='rejected')).toHaveLength(1);
    const saved = await service.vehicleSelection();
    expect(saved.version).toBe(1);
    expect(saved.brandNames).toHaveLength(1);
    expect(await db.brand.count()).toBe(count);
    const audit = await db.auditLog.findFirstOrThrow({ where: { userId: 'brand-selection-staff' } });
    expect(audit.metadata).toEqual({ version: 1, count: 1 });
  });
  it('checks the current role and active status before writing the selection', async () => {
    for (const data of [{ role: 'SALES_MANAGER' as const }, { role: 'INVENTORY_MANAGER' as const, status: 'SUSPENDED' as const }]) {
      await db.user.update({ where: { id: 'brand-selection-staff' }, data });
      await expect(service.saveVehicleSelection({ brandNames: ['Toyota'], expectedVersion: 0 }, 'brand-selection-staff')).rejects.toThrow();
    }
    expect(await db.vehicleBrandSelection.count()).toBe(0);
  });
  it('rolls back selection changes when auditing fails', async () => {
    const broken = new BrandsService({ $transaction: (operation: any, options: any) => db.$transaction(tx => operation(new Proxy(tx, { get(target,key) {
      if (key==='auditLog') return { create: async () => { throw new Error('Synthetic audit failure'); } };
      return Reflect.get(target,key);
    } })),options) } as any);
    await expect(broken.saveVehicleSelection({ brandNames: ['Toyota'], expectedVersion: 0 }, 'brand-selection-staff')).rejects.toThrow('Synthetic audit failure');
    expect(await db.vehicleBrandSelection.count()).toBe(0);
  });
});
