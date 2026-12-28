import { test, expect, apiURL, browserLogin } from './support/fixtures';
import { randomUUID } from 'node:crypto';

test('staff adds locations, assigns multiple to a new car and customers filter by location', async ({
  page,
  request,
  db,
}, info) => {
  const session = await browserLogin(page, request, 'INVENTORY_MANAGER');
  const suffix = randomUUID().slice(0, 8),
    first = 'Trichy ' + suffix,
    second = 'Chennai ' + suffix;
  const ids: string[] = [];
  let carId: string | undefined, modelId: string | undefined;
  try {
    await page.goto('/admin/locations');
    for (const name of [first, second]) {
      await page.getByLabel('Location name', { exact: true }).fill(name);
      await page
        .getByRole('button', { name: 'Add location', exact: true })
        .click();
      await expect(page.getByRole('status')).toContainText('Location saved');
      const row = await db.location.findFirstOrThrow({ where: { name } });
      ids.push(row.id);
      await expect(page.getByRole('row').filter({ hasText: name })).toHaveCount(
        1,
      );
    }
    await page.goto('/admin/vehicles/new');
    await page
      .getByRole('checkbox', {
        name: 'Create and publish with photo colour previews',
      })
      .uncheck();
    await page
      .getByRole('combobox', { name: 'Make', exact: true })
      .selectOption('E2E Motors');
    await page.getByLabel(/^Model \*/).selectOption('__other');
    await page
      .getByPlaceholder('Enter model', { exact: true })
      .fill('Location QA ' + suffix);
    await page.getByLabel(/^Variant \/ trim/).selectOption('__other');
    await page
      .getByPlaceholder('Enter variant / trim', { exact: true })
      .fill('Base');
    await page.getByPlaceholder('Aurora Black Pearl').fill('White');
    await page
      .getByRole('button', {
        name: 'Save Vehicle & Generate AI Assets',
        exact: true,
      })
      .click();
    await expect(
      page.getByText('Choose at least one location for this car.', {
        exact: true,
      }),
    ).toBeVisible();
    await page
      .getByRole('group', { name: 'Available locations', exact: true })
      .getByLabel(first, { exact: true })
      .check();
    await page
      .getByRole('group', { name: 'Available locations', exact: true })
      .getByLabel(second, { exact: true })
      .check();
    await page
      .getByRole('button', {
        name: 'Save Vehicle & Generate AI Assets',
        exact: true,
      })
      .click();
    await expect(page).toHaveURL(/\/admin\/vehicles\/pipeline\?id=/);
    carId = new URL(page.url()).searchParams.get('id')!;
    const car = await db.vehicle.findUniqueOrThrow({
      where: { id: carId },
      include: { locations: true },
    });
    modelId = car.modelId;
    expect(car.locations.map((place) => place.id).sort()).toEqual(
      [...ids].sort(),
    );
    // Publication remains an independent review boundary; make only this owned fixture public for picker checks.
    await db.vehicle.update({
      where: { id: carId },
      data: { status: 'AVAILABLE', publicationStatus: 'PUBLISHED' },
    });
    await page
      .getByRole('group', { name: 'Car availability locations' })
      .getByLabel(second, { exact: true })
      .uncheck();
    await page
      .getByRole('button', { name: 'Save car locations', exact: true })
      .click();
    await expect(page.getByRole('status')).toContainText('Car locations saved');
    await page.goto('/');
    const picker = page.getByRole('combobox', {
      name: 'Your location',
      exact: true,
    });
    await picker.selectOption(ids[0]);
    await page.goto('/vehicles');
    await expect(picker).toHaveValue(ids[0]);
    await expect(
      page.getByRole('heading', { name: new RegExp('Location QA ' + suffix) }),
    ).toBeVisible();
    await page.reload();
    await expect(picker).toHaveValue(ids[0]);
    await page.goto('/vehicles?make=E2E%20Motors&page=9');
    await expect(picker).toHaveValue(ids[0]);
    await picker.selectOption(ids[1]);
    await expect(page).not.toHaveURL(/[?&]page=/);
    await expect(page.getByRole('combobox', { name: 'Filter by make' })).toHaveValue('E2E Motors');
    await expect(
      page.getByRole('heading', { name: new RegExp('Location QA ' + suffix) }),
    ).toHaveCount(0);
    await expect(
      page.getByText('0 vehicles available', { exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({ path: info.outputPath('location-picker.png') });
    await page.goto('/admin/locations');
    await page
      .getByRole('button', { name: 'Edit ' + first, exact: true })
      .click();
    await page
      .getByRole('checkbox', { name: 'Active on website and Add Car' })
      .uncheck();
    await page
      .getByRole('button', { name: 'Save location', exact: true })
      .click();
    await expect(page.getByRole('status')).toContainText('Location saved');
    await page.goto('/');
    await expect(
      picker.locator('option').filter({ hasText: first }),
    ).toHaveCount(0);
  } finally {
    if (!carId)
      carId = (
        await db.vehicle.findFirst({
          where: { model: { name: 'Location QA ' + suffix } },
        })
      )?.id;
    if (carId) {
      const car = await db.vehicle.findUnique({ where: { id: carId } });
      modelId ??= car?.modelId;
      await db.vehicle.deleteMany({ where: { id: carId } });
    }
    if (modelId) await db.model.delete({ where: { id: modelId } });
    await db.location.deleteMany({
      where: { OR: [{ id: { in: ids } }, { name: { in: [first, second] } }] },
    });
  }
});
