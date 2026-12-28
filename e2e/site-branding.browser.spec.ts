import { test, expect, apiURL, browserLogin } from './support/fixtures';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
test('admin saves branding and website/admin tabs, headers and icons reuse it after navigation', async ({
  page,
  request,
}, info) => {
  const session = await browserLogin(page, request, 'SUPER_ADMIN');
  const headers = { Authorization: `Bearer ${session.token}` };
  const previous = await (await request.get(apiURL + '/site-branding')).json();
  const oldIcon = previous.hasIcon
    ? await (await request.get(apiURL + '/site-branding/icon')).body()
    : null;
  const name = 'Synthetic Cars';
  const title = `Synthetic website ${info.project.name}`;
  const adminTitle = `Synthetic admin ${info.project.name}`;
  const visitor = await page.context().newPage();
  await visitor.route('**/*', route => ['127.0.0.1','localhost','[::1]'].includes(new URL(route.request().url()).hostname) ? route.continue() : route.abort('blockedbyclient'));
  await visitor.goto('/');
  await expect(visitor).toHaveTitle(previous.websiteTitle);
  try {
    await page.goto('/admin/settings');
    await page.getByLabel('Site name', { exact: true }).fill(name);
    await page.getByLabel('Website tab title', { exact: true }).fill(title);
    await page.getByLabel('Admin tab title', { exact: true }).fill(adminTitle);
    await page
      .getByLabel('Website and admin icon', { exact: true })
      .setInputFiles({
        name: 'synthetic-icon.png',
        mimeType: 'image/png',
        buffer: await readFile(
          join(
            process.env.CAR_E2E_ARTIFACT_DIR!,
            'public-assets',
            'e2e-car.png',
          ),
        ),
      });
    await expect(page.getByAltText('Brand icon preview')).toHaveAttribute(
      'src',
      /^data:image\/png/,
    );
    await page
      .getByRole('button', { name: 'Save branding', exact: true })
      .click();
    await expect(page.getByRole('status')).toContainText('Branding saved');
    await expect(page).toHaveTitle(adminTitle);
    await expect(visitor).toHaveTitle(title);
    await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute(
      'href',
      /\/site-branding\/icon\?v=\d+/,
    );
    await page.goto('/');
    await expect(page).toHaveTitle(title);
    await expect(
      page.getByRole('link', { name: name + ' home', exact: true }),
    ).toBeVisible();
    await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute(
      'type',
      'image/png',
    );
    await page.getByRole('link', { name: 'Our story', exact: true }).click();
    await expect(page).toHaveTitle('About ' + name + ' | ' + name);
    await page.goto('/admin/settings');
    await expect(page.getByLabel('Site name', { exact: true })).toHaveValue(
      name,
    );
    await page
      .getByRole('button', { name: 'Use default icon', exact: true })
      .click();
    await page
      .getByRole('button', { name: 'Save branding', exact: true })
      .click();
    await expect(page.getByRole('status')).toContainText('Branding saved');
    await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute(
      'href',
      '/branding/primedrive-icon.svg',
    );
    await expect(page).toHaveTitle(adminTitle);
  } finally {
    await visitor.close();
    const current = await (await request.get(apiURL + '/site-branding')).json();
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
    });
  }
});
