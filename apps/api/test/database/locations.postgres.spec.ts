import 'reflect-metadata';
import { PrismaClient } from '@prisma/client';
import { LocationsService } from '../../src/modules/locations/locations.service';
const {
  requireTestDatabaseUrl,
  requireOwnedSchema,
} = require('../../../../scripts/lib/test-database.cjs');
const url = requireTestDatabaseUrl(process.env.CAR_TEST_DATABASE_URL);
if (
  url.searchParams.get('schema') !==
  requireOwnedSchema(process.env.CAR_TEST_DATABASE_SCHEMA)
)
  throw new Error('Owned schema required');

describe('Persisted location management', () => {
  const db = new PrismaClient({ datasources: { db: { url: url.toString() } } });
  const service = new LocationsService(db as any);
  const actor = 'location-staff';
  const values = {
    name: 'Synthetic Location',
    city: 'Synthetic City',
    address: '',
    state: '',
    active: true,
    expectedVersion: 0,
  };
  beforeEach(async () => {
    await db.location.deleteMany({
      where: {
        name: { startsWith: 'Synthetic Location', mode: 'insensitive' },
      },
    });
    await db.auditLog.deleteMany({ where: { userId: actor } });
    await db.user.upsert({
      where: { id: actor },
      create: {
        id: actor,
        email: 'locations@e2e.invalid',
        name: 'Synthetic staff',
        passwordHash: 'not-a-login',
        role: 'INVENTORY_MANAGER',
      },
      update: { role: 'INVENTORY_MANAGER', status: 'ACTIVE' },
    });
  });
  afterAll(() => db.$disconnect());
  it('allows one concurrent same-name creation and records exactly one audit', async () => {
    const saves = await Promise.allSettled([
      service.save(values, actor),
      service.save({ ...values, name: values.name.toLowerCase() }, actor),
    ]);
    expect(
      saves.filter((result) => result.status === 'fulfilled'),
    ).toHaveLength(1);
    expect(saves.filter((result) => result.status === 'rejected')).toHaveLength(
      1,
    );
    expect(await db.auditLog.count({ where: { userId: actor } })).toBe(1);
  });
  it('rejects stale updates, hides inactive locations publicly and retains them privately', async () => {
    const created = (await service.save(values, actor))!;
    const saves = await Promise.allSettled(
      ['A', 'B'].map((suffix) =>
        service.save(
          { ...values, name: values.name + suffix, expectedVersion: 1 },
          actor,
          created.id,
        ),
      ),
    );
    expect(
      saves.filter((result) => result.status === 'fulfilled'),
    ).toHaveLength(1);
    const current = await db.location.findUniqueOrThrow({
      where: { id: created.id },
    });
    await service.save(
      { ...values, active: false, expectedVersion: current.version },
      actor,
      created.id,
    );
    expect(
      (await service.listPublic()).some((row) => row.id === created.id),
    ).toBe(false);
    expect(
      (await service.listAdmin()).find((row) => row.id === created.id)?.active,
    ).toBe(false);
  });
  it('rechecks current role/status and rejects demoted or suspended actors', async () => {
    for (const changes of [
      { role: 'CUSTOMER' as const },
      { role: 'INVENTORY_MANAGER' as const, status: 'SUSPENDED' as const },
    ]) {
      await db.user.update({ where: { id: actor }, data: changes });
      await expect(service.save(values, actor)).rejects.toThrow();
    }
  });
  it('rolls back a location write if auditing fails', async () => {
    const broken = new LocationsService({
      $transaction: (operation: any, options: any) =>
        db.$transaction(
          (tx) =>
            operation(
              new Proxy(tx, {
                get(target, key) {
                  if (key === 'auditLog')
                    return {
                      create: async () => {
                        throw Error('Synthetic audit failure');
                      },
                    };
                  return Reflect.get(target, key);
                },
              }),
            ),
          options,
        ),
    } as any);
    await expect(broken.save(values, actor)).rejects.toThrow(
      'Synthetic audit failure',
    );
    expect(await db.location.count({ where: { name: values.name } })).toBe(0);
  });
});
