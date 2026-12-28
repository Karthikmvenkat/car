import { randomUUID } from 'node:crypto';
import { test, expect, apiURL, login } from './support/fixtures';

test('locations enforce roles, multi-car assignments, concurrency and public visibility', async ({
  request,
  db,
}) => {
  expect((await request.get(apiURL + '/locations/admin')).status()).toBe(401);
  expect(
    (await request.post(apiURL + '/locations', { data: {} })).status(),
  ).toBe(401);
  for (const role of [
    'SUPER_ADMIN',
    'ADMIN',
    'INVENTORY_MANAGER',
    'SALES_MANAGER',
    'CONTENT_EDITOR',
    'ANALYST',
    'CUSTOMER',
  ]) {
    const session = await login(request, role),
      headers = { Authorization: 'Bearer ' + session.token };
    const allowed = ['SUPER_ADMIN', 'ADMIN', 'INVENTORY_MANAGER'].includes(
      role,
    );
    expect(
      (await request.get(apiURL + '/locations/admin', { headers })).status(),
    ).toBe(allowed ? 200 : 403);
    expect(
      (
        await request.put(apiURL + '/locations/vehicles/missing', {
          headers,
          data: { locationIds: ['e2e-location'], expectedLocationIds: [] },
        })
      ).status(),
    ).toBe(allowed ? 404 : 403);
  }
  const session = await login(request, 'INVENTORY_MANAGER'),
    headers = { Authorization: 'Bearer ' + session.token };
  const suffix = randomUUID().slice(0, 8);
  const values = {
    name: 'Trichy ' + suffix,
    city: 'Trichy',
    address: '',
    state: 'Tamil Nadu',
    active: true,
    expectedVersion: 0,
  };
  const ids: string[] = [],
    cars: string[] = [],
    models: string[] = [];
  try {
    for (const name of [values.name, 'Chennai ' + suffix]) {
      const response = await request.post(apiURL + '/locations', {
        headers,
        data: { ...values, name },
      });
      expect(response.status()).toBe(201);
      ids.push((await response.json()).id);
    }
    expect(
      (
        await request.post(apiURL + '/locations', {
          headers,
          data: { ...values, name: values.name.toLowerCase() },
        })
      ).status(),
    ).toBe(409);
    for (const patch of [
      { active: 'false' },
      { expectedVersion: '0' },
      { name: '  ' },
      { actor: 'forged' },
    ])
      expect(
        (
          await request.post(apiURL + '/locations', {
            headers,
            data: { ...values, name: 'Bad ' + suffix, ...patch },
          })
        ).status(),
      ).toBe(400);
    const config = {
      make: 'E2E Motors',
      model: 'Location Model ' + suffix,
      variant: 'Base',
      year: 2026,
      bodyType: 'SUV',
      fuelType: 'Electric',
      transmission: 'Automatic',
      photoMode: true,
      price: 1000000,
      generateAssets: false,
      colours: [
        {
          name: 'White',
          previewHex: '#ffffff',
          imageUrl: 'https://example.invalid/car.png',
        },
      ],
      locationIds: ids,
    };
    for (const locationIds of [[], [ids[0], ids[0]], ['missing'], 'missing'])
      expect(
        (
          await request.post(apiURL + '/admin/configurator/vehicles', {
            headers,
            data: { ...config, locationIds },
          })
        ).status(),
      ).toBe(400);
    const created = await request.post(
      apiURL + '/admin/configurator/vehicles',
      { headers, data: config },
    );
    expect(created.status()).toBe(201);
    const car = (await created.json()).vehicle;
    cars.push(car.id);
    models.push(car.modelId);
    expect(car.locations.map((location: any) => location.id).sort()).toEqual(
      [...ids].sort(),
    );
    const rows = await (await request.get(apiURL + '/locations')).json();
    expect(
      Object.keys(rows.find((row: any) => row.id === ids[0])).sort(),
    ).toEqual(['city', 'id', 'name']);
    for (const id of ids)
      expect(
        (
          await (
            await request.get(
              apiURL + '/configurator/vehicles?locationId=' + id,
            )
          ).json()
        ).map((row: any) => row.id),
      ).toEqual([car.id]);
    await db.vehicle.update({
      where: { id: car.id },
      data: { publicationStatus: 'UNPUBLISHED' },
    });
    expect(
      await (
        await request.get(
          apiURL + '/configurator/vehicles?locationId=' + ids[0],
        )
      ).json(),
    ).toEqual([]);
    await db.vehicle.update({
      where: { id: car.id },
      data: { publicationStatus: 'PUBLISHED', status: 'RESERVED' },
    });
    expect(
      await (
        await request.get(
          apiURL + '/configurator/vehicles?locationId=' + ids[0],
        )
      ).json(),
    ).toEqual([]);
    await db.vehicle.update({
      where: { id: car.id },
      data: { status: 'AVAILABLE' },
    });
    const legacy = await request.post(apiURL + '/vehicles', { headers, data: { brandSlug: 'e2e-motors', modelSlug: car.model.slug, variant: 'Legacy location', year: 2027, price: 1000000, locationId: ids[0] } });
    expect(legacy.status()).toBe(201);
    const legacyCar = await legacy.json(); cars.push(legacyCar.id);
    expect((await db.vehicle.findUniqueOrThrow({ where: { id: legacyCar.id }, include: { locations: true } })).locations.map(place => place.id)).toEqual([ids[0]]);
    expect((await request.put(apiURL + '/vehicles/' + legacyCar.id, { headers, data: { locationId: ids[1] } })).status()).toBe(200);
    expect((await db.vehicle.findUniqueOrThrow({ where: { id: legacyCar.id }, include: { locations: true } })).locations.map(place => place.id)).toEqual([ids[1]]);
    const saves = await Promise.all(
      ids.map((id) =>
        request.put(apiURL + '/locations/vehicles/' + car.id, {
          headers,
          data: { locationIds: [id], expectedLocationIds: ids },
        }),
      ),
    );
    expect(saves.map((response) => response.status()).sort()).toEqual([
      200, 409,
    ]);
    const before = await db.vehicle.findUniqueOrThrow({
      where: { id: car.id },
      include: { locations: true },
    });
    const disabled = await request.put(apiURL + '/locations/' + ids[0], {
      headers,
      data: { ...values, active: false, expectedVersion: 1 },
    });
    expect(disabled.status()).toBe(200);
    expect(
      (
        await request.get(
          apiURL + '/configurator/vehicles?locationId=' + ids[0],
        )
      ).status(),
    ).toBe(404);
    expect(
      (
        await request.post(apiURL + '/admin/configurator/vehicles', {
          headers,
          data: config,
        })
      ).status(),
    ).toBe(400);
    expect(
      (
        await request.put(apiURL + '/locations/vehicles/' + car.id, {
          headers,
          data: {
            locationIds: [ids[0]],
            expectedLocationIds: before.locations.map((place) => place.id),
          },
        })
      ).status(),
    ).toBe(400);
    expect(
      (
        await request.get(apiURL + '/configurator/vehicles?locationId=unknown')
      ).status(),
    ).toBe(404);
  } finally {
    await db.vehicle.deleteMany({ where: { id: { in: cars } } });
    await db.model.deleteMany({ where: { id: { in: models } } });
    await db.location.deleteMany({ where: { id: { in: ids } } });
  }
});
