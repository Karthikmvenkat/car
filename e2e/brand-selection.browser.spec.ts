import { test, expect, apiURL, browserLogin } from './support/fixtures';
test('saved brand choices alone appear in Add Car and an empty selection blocks adding', async ({
  page,
  request,
  db,
}) => {
  const session = await browserLogin(page, request, 'INVENTORY_MANAGER');
  const headers = { Authorization: `Bearer ${session.token}` };
  const initial = await (
    await request.get(apiURL + '/brands/vehicle-selection', { headers })
  ).json();
  const cars = await db.vehicle.count();
  try {
    await page.goto('/admin/brands');
    await page
      .getByRole('button', { name: 'Choose brands for Add Car' })
      .click();
    const dialog = page.getByRole('dialog', {
      name: 'Allowed brands for Add Car',
    });
    await expect(
      dialog.getByLabel('E2E Motors', { exact: true }),
    ).toBeChecked();
    await dialog.getByLabel('E2E Motors', { exact: true }).uncheck();
    await dialog.getByLabel('Toyota', { exact: true }).check();
    await dialog.getByLabel('Hyundai', { exact: true }).check();
    await dialog.getByRole('button', { name: 'Save allowed brands' }).click();
    await expect(dialog.getByRole('status')).toContainText(
      'Allowed brands saved',
    );
    await dialog.getByRole('button', { name: 'Close brand selection' }).click();
    await page.goto('/admin/vehicles/new');
    const makes = page.getByRole('combobox', { name: 'Make', exact: true });
    await expect(makes).toBeEnabled();
    expect(await makes.locator('option').allTextContents()).toEqual([
      'Select make',
      'Hyundai',
      'Toyota',
    ]);
    await makes.selectOption('Toyota');
    await page.reload();
    await expect(makes.locator('option')).toHaveCount(3);
    await page.goto('/admin/brands');
    await page
      .getByRole('button', { name: 'Choose brands for Add Car' })
      .click();
    await expect(dialog.getByLabel('Toyota', { exact: true })).toBeChecked();
    await dialog.getByLabel('Toyota', { exact: true }).uncheck();
    await dialog.getByLabel('Hyundai', { exact: true }).uncheck();
    await dialog.getByRole('button', { name: 'Save allowed brands' }).click();
    await expect(dialog.getByRole('status')).toContainText(
      'Allowed brands saved',
    );
    await dialog.getByRole('button', { name: 'Close brand selection' }).click();
    await page.goto('/admin/vehicles/new');
    await expect(makes).toBeDisabled();
    await expect(makes.locator('option')).toHaveText(['No brands selected']);
    await expect(
      page.getByRole('link', {
        name: 'Select allowed brands in Brands & Models',
        exact: true,
      }),
    ).toBeVisible();
    expect(await db.vehicle.count()).toBe(cars);
  } finally {
    const current = await (
      await request.get(apiURL + '/brands/vehicle-selection', { headers })
    ).json();
    await request.post(apiURL + '/brands/vehicle-selection', {
      headers,
      data: {
        brandNames: initial.brandNames,
        expectedVersion: current.version,
      },
    });
  }
});
