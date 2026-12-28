import { test, expect, apiURL, login } from './support/fixtures';
test('brand selection protects permissions, validates saves and enforces both create paths', async ({
  request,
  db,
}) => {
  expect(
    (await request.get(apiURL + '/brands/vehicle-selection')).status(),
  ).toBe(401);
  for (const role of [
    'CUSTOMER',
    'SALES_MANAGER',
    'CONTENT_EDITOR',
    'ANALYST',
  ]) {
    const session = await login(request, role);
    const headers = { Authorization: `Bearer ${session.token}` };
    expect(
      (
        await request.get(apiURL + '/brands/vehicle-selection', { headers })
      ).status(),
    ).toBe(403);
    expect(
      (
        await request.post(apiURL + '/brands/vehicle-selection', {
          headers,
          data: { brandNames: ['Toyota'], expectedVersion: 0 },
        })
      ).status(),
    ).toBe(403);
  }
  const session = await login(request, 'INVENTORY_MANAGER');
  const headers = { Authorization: `Bearer ${session.token}` };
  const current = await (
    await request.get(apiURL + '/brands/vehicle-selection', { headers })
  ).json();
  const brandCount = await db.brand.count(),
    carCount = await db.vehicle.count();
  try {
    for (const patch of [
      { brandNames: ['Toyota', ' toyota '] },
      { brandNames: [123] },
      { brandNames: [' '] },
      { expectedVersion: String(current.version) },
      { userId: 'forbidden' },
    ])
      expect(
        (
          await request.post(apiURL + '/brands/vehicle-selection', {
            headers,
            data: {
              brandNames: ['Toyota'],
              expectedVersion: current.version,
              ...patch,
            },
          })
        ).status(),
      ).toBe(400);
    const saves = await Promise.all(
      ['Toyota', 'Hyundai'].map((name) =>
        request.post(apiURL + '/brands/vehicle-selection', {
          headers,
          data: { brandNames: [name], expectedVersion: current.version },
        }),
      ),
    );
    expect(saves.map((result) => result.status()).sort()).toEqual([200, 409]);
    expect(await db.brand.count()).toBe(brandCount);
    const config = {
      locationIds: ['e2e-location'],
      make: 'E2E Motors',
      model: 'Aster',
      year: 2026,
      variant: 'Base',
      bodyType: 'SUV',
      fuelType: 'Electric',
      transmission: 'Automatic',
      photoMode: true,
      price: 1000000,
      colours: [
        {
          name: 'Synthetic White',
          previewHex: '#ffffff',
          imageUrl: 'https://example.invalid/car.png',
          availabilityStatus: 'AVAILABLE',
        },
      ],
    };
    const blockedConfig = await request.post(
      apiURL + '/admin/configurator/vehicles',
      { headers, data: config },
    );
    expect(blockedConfig.status()).toBe(400);
    expect(JSON.stringify(await blockedConfig.json())).toContain(
      'not selected',
    );
    const blockedLegacy = await request.post(apiURL + '/vehicles', {
      headers,
      data: {
        brandSlug: 'e2e-motors',
        modelSlug: 'aster',
        variant: 'Base',
        year: 2026,
        price: 1000000,
      },
    });
    expect(blockedLegacy.status()).toBe(400);
    expect(JSON.stringify(await blockedLegacy.json())).toContain(
      'not selected',
    );
    expect(await db.vehicle.count()).toBe(carCount);
    const selected = await (
      await request.get(apiURL + '/brands/vehicle-selection', { headers })
    ).json();
    expect(
      (
        await request.post(apiURL + '/brands/vehicle-selection', {
          headers,
          data: { brandNames: [], expectedVersion: selected.version },
        })
      ).status(),
    ).toBe(200);
    const empty = await (
      await request.get(apiURL + '/brands/vehicle-selection', { headers })
    ).json();
    expect(empty.brandNames).toEqual([]);
    expect(await db.vehicle.count()).toBe(carCount);
    const emptySelection = await (
      await request.get(apiURL + '/brands/vehicle-selection', { headers })
    ).json();
    expect(
      (
        await request.post(apiURL + '/brands/vehicle-selection', {
          headers,
          data: {
            brandNames: ['E2E Motors'],
            expectedVersion: emptySelection.version,
          },
        })
      ).status(),
    ).toBe(200);
    const allowed = await request.post(
      apiURL + '/admin/configurator/vehicles',
      { headers, data: { ...config, make: '  e2e motors  ' } },
    );
    expect(allowed.status()).toBe(201);
    const added = await allowed.json();
    expect(added.vehicle.brand.name).toBe('E2E Motors');
    expect(
      (
        await request.delete(apiURL + '/vehicles/' + added.vehicle.id, {
          headers,
        })
      ).status(),
    ).toBe(200);
  } finally {
    const latest = await (
      await request.get(apiURL + '/brands/vehicle-selection', { headers })
    ).json();
    expect(
      (
        await request.post(apiURL + '/brands/vehicle-selection', {
          headers,
          data: {
            brandNames: current.brandNames,
            expectedVersion: latest.version,
          },
        })
      ).status(),
    ).toBe(200);
  }
});
