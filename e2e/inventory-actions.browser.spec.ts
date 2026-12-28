import { randomUUID } from 'node:crypto';
import { test, expect, apiURL, browserLogin } from './support/fixtures';

test('staff can add/select a brand and safely delete a car without losing quotations', async ({ page, request, db }) => {
  const session = await browserLogin(page, request, 'INVENTORY_MANAGER');
  const headers = { Authorization: `Bearer ${session.token}` };
  const initial = await (await request.get(apiURL + '/brands/vehicle-selection', { headers })).json();
  const name = 'Inventory QA ' + randomUUID().slice(0, 8);
  let brandId: string | undefined, modelId: string | undefined, carId: string | undefined, enquiryId: string | undefined, quoteId: string | undefined;
  try {
    await page.goto('/admin/brands');
    await page.getByLabel('Brand name', { exact: true }).fill(name);
    await page.getByRole('button', { name: 'Add brand', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: name + ' added.' })).toBeVisible();
    brandId = (await db.brand.findFirstOrThrow({ where: { name } })).id;
    await expect(page.getByRole('row').filter({ hasText: name })).toHaveCount(1);
    await page.getByLabel('Brand name', { exact: true }).fill(name);
    await page.getByRole('button', { name: 'Add brand', exact: true }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'already exists' })).toBeVisible();
    await page.getByRole('button', { name: 'Choose brands for Add Car' }).click();
    const dialog = page.getByRole('dialog', { name: 'Allowed brands for Add Car' });
    await dialog.getByLabel(name, { exact: true }).check();
    await dialog.getByRole('button', { name: 'Save allowed brands' }).click();
    await expect(dialog.getByRole('status')).toContainText('Allowed brands saved');
    await dialog.getByRole('button', { name: 'Close brand selection' }).click();
    await page.goto('/admin/vehicles/new');
    await expect(page.getByRole('combobox', { name: 'Make', exact: true }).locator('option').filter({ hasText: name })).toHaveCount(1);
    const model = await db.model.create({ data: { brandId, name: 'QA Car', slug: 'qa-car' } }); modelId = model.id;
    // A legacy car without colours/jobs must also appear in the private inventory.
    const car = await db.vehicle.create({ data: { brandId, modelId, slug: 'qa-' + randomUUID(), year: 2026, condition: 'NEW', price: 1000000, currency: 'INR', mileage: 0, fuelType: 'Petrol', transmission: 'Automatic', bodyStyle: 'SUV', exteriorColor: 'White', status: 'AVAILABLE', publicationStatus: 'PUBLISHED' } }); carId = car.id;
    const requestKey = randomUUID();
    const quote = await request.post(apiURL + '/quotations', { data: { requestKey, vehicleSlug: car.slug, phone: '9' + String(Date.now()).slice(-9), email: requestKey + '@e2e.invalid', consent: true } });
    expect(quote.status()).toBe(201);
    quoteId = (await db.quotationRequest.findUniqueOrThrow({ where: { requestKey } })).id;
    await page.goto('/admin/vehicles');
    const remove = page.getByRole('button', { name: `Delete 2026 ${name} QA Car`, exact: true });
    page.once('dialog', event => event.dismiss()); await remove.click();
    expect(await db.vehicle.findUnique({ where: { id: carId } })).not.toBeNull();
    const enquiry = await db.enquiry.create({ data: { vehicleId: carId, name: 'QA', email: 'qa@e2e.invalid', message: 'Synthetic deletion protection' } }); enquiryId = enquiry.id;
    page.once('dialog', event => event.accept()); await remove.click();
    await expect(page.getByText('This car has customer enquiries', { exact: false })).toBeVisible();
    expect(await db.enquiry.findUnique({ where: { id: enquiryId } })).not.toBeNull();
    await db.enquiry.delete({ where: { id: enquiryId } }); enquiryId = undefined;
    page.once('dialog', event => event.accept()); await remove.click();
    await expect(page.getByRole('status')).toContainText('deleted.');
    await page.reload(); await expect(remove).toHaveCount(0);
    expect(await db.vehicle.findUnique({ where: { id: carId } })).toBeNull();
    expect(await db.quotationRequest.findUnique({ where: { id: quoteId } })).not.toBeNull();
  } finally {
    const current = await (await request.get(apiURL + '/brands/vehicle-selection', { headers })).json();
    expect((await request.post(apiURL + '/brands/vehicle-selection', { headers, data: { brandNames: initial.brandNames, expectedVersion: current.version } })).status()).toBe(200);
    if (enquiryId) await db.enquiry.deleteMany({ where: { id: enquiryId } });
    if (carId) await db.vehicle.deleteMany({ where: { id: carId } });
    if (quoteId) await db.quotationRequest.delete({ where: { id: quoteId } });
    if (modelId) await db.model.delete({ where: { id: modelId } });
    const ownedBrand = brandId ?? (await db.brand.findFirst({ where: { name } }))?.id;
    if (ownedBrand) await db.brand.delete({ where: { id: ownedBrand } });
  }
});
