import { test, expect, apiURL, login } from './support/fixtures';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
test('site branding has public reads, admin-only versioned saves and normalized icons', async ({
  request,
  db,
}) => {
  const previous = await (await request.get(apiURL + '/site-branding')).json();
  const oldIcon = previous.hasIcon
    ? await (await request.get(apiURL + '/site-branding/icon')).body()
    : null;
  const profile = {
    siteName: 'Synthetic brand',
    websiteTitle: 'Synthetic website',
    adminTitle: 'Synthetic admin',
  };
  expect(
    (
      await request.post(apiURL + '/site-branding', {
        data: { ...profile, expectedVersion: previous.version },
      })
    ).status(),
  ).toBe(401);
  for (const role of [
    'CUSTOMER',
    'INVENTORY_MANAGER',
    'SALES_MANAGER',
    'CONTENT_EDITOR',
    'ANALYST',
  ]) {
    const session = await login(request, role);
    expect(
      (
        await request.post(apiURL + '/site-branding', {
          headers: { Authorization: `Bearer ${session.token}` },
          data: { ...profile, expectedVersion: previous.version },
        })
      ).status(),
    ).toBe(403);
  }
  const session = await login(request, 'ADMIN');
  const headers = { Authorization: `Bearer ${session.token}` };
  const iconDataUrl =
    'data:image/png;base64,' +
    (
      await readFile(
        join(process.env.CAR_E2E_ARTIFACT_DIR!, 'public-assets', 'e2e-car.png'),
      )
    ).toString('base64');
  try {
    for (const patch of [
      { expectedVersion: String(previous.version) },
      { siteName: {} },
      { iconDataUrl: null },
      { iconDataUrl: 'https://example.invalid/icon.svg' },
      { actorId: 'forbidden' },
    ])
      expect(
        (
          await request.post(apiURL + '/site-branding', {
            headers,
            data: { ...profile, expectedVersion: previous.version, ...patch },
          })
        ).status(),
      ).toBe(400);
    const results = await Promise.all(
      ['Synthetic A', 'Synthetic B'].map((siteName) =>
        request.post(apiURL + '/site-branding', {
          headers,
          data: {
            ...profile,
            siteName,
            iconDataUrl,
            expectedVersion: previous.version,
          },
        }),
      ),
    );
    expect(results.map((response) => response.status()).sort()).toEqual([
      200, 409,
    ]);
    const current = await (await request.get(apiURL + '/site-branding')).json();
    expect(current.hasIcon).toBe(true);
    expect(Object.keys(current).sort()).toEqual([
      'adminTitle',
      'hasIcon',
      'siteName',
      'version',
      'websiteTitle',
    ]);
    const image = await request.get(apiURL + '/site-branding/icon');
    expect(image.status()).toBe(200);
    expect(image.headers()['content-type']).toContain('image/png');
    expect(image.headers()['x-content-type-options']).toBe('nosniff');
    const bytes = await image.body();
    expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(
      (
        await request.post(apiURL + '/site-branding', {
          headers,
          data: { ...profile, expectedVersion: current.version },
        })
      ).status(),
    ).toBe(200);
    expect(
      (await (await request.get(apiURL + '/site-branding/icon')).body()).equals(
        bytes,
      ),
    ).toBe(true);
    const changed = await (await request.get(apiURL + '/site-branding')).json();
    expect(
      (
        await request.post(apiURL + '/site-branding', {
          headers,
          data: {
            ...profile,
            iconDataUrl: '',
            expectedVersion: changed.version,
          },
        })
      ).status(),
    ).toBe(200);
    expect((await request.get(apiURL + '/site-branding/icon')).status()).toBe(
      404,
    );
    const audit = await db.auditLog.findFirstOrThrow({
      where: { action: 'SITE_BRANDING_UPDATED' },
      orderBy: { createdAt: 'desc' },
    });
    expect(Object.keys(audit.metadata as object).sort()).toEqual([
      'hasIcon',
      'version',
    ]);
  } finally {
    const current = await (await request.get(apiURL + '/site-branding')).json();
    expect(
      (
        await request.post(apiURL + '/site-branding', {
          headers,
          data: {
            siteName: previous.siteName,
            websiteTitle: previous.websiteTitle,
            adminTitle: previous.adminTitle,
            expectedVersion: current.version,
            iconDataUrl: oldIcon
              ? 'data:image/png;base64,' + oldIcon.toString('base64')
              : '',
          },
        })
      ).status(),
    ).toBe(200);
  }
});
