import { test, expect, apiURL, browserLogin, login } from './support/fixtures';

test('staff price a walk-in customer quotation from an unpublished car', async ({
  page,
  request,
  db,
}, info) => {
  // First browser hit pays the isolated Next dev compile for the admin page.
  test.setTimeout(150_000);
  const session = await browserLogin(page, request, 'SALES_MANAGER');
  const headers = { Authorization: `Bearer ${session.token}` };
  const email = `manual-${info.project.name}@e2e.invalid`;
  await page.goto('/admin/quotations');
  await expect(
    page.getByRole('heading', { name: 'Requested quotations' }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'New quotation', exact: true })
    .click();
  const manual = page.getByRole('dialog', {
    name: 'New quotation',
    exact: true,
  });
  await manual.getByLabel('Search the inventory car').fill('unpublished');
  const option = manual.getByRole('button', { name: /E2E Motors Unpublished/ });
  await expect(option).toContainText('Not published');
  await option.click();
  await manual.getByLabel('Colour').selectOption({ label: 'Ocean Blue' });
  await manual.getByLabel('Customer phone').fill('9876500177');
  await manual.getByLabel('Customer email').fill(email);
  await manual.getByLabel('Registration state').selectOption('PY');
  await manual.getByLabel(/The customer agreed to be contacted/).check();
  await page.screenshot({
    path: info.outputPath('quotation-manual-dialog.png'),
    fullPage: true,
  });
  await manual
    .getByRole('button', { name: 'Create request and price it' })
    .click();
  await expect(manual).not.toBeVisible();
  const draft = page.getByRole('dialog', {
    name: 'Prepare quotation',
    exact: true,
  });
  await expect(draft).toContainText('9876500177');
  await expect(draft).toContainText(email);
  await expect(draft).toContainText('Registration PY');
  await draft.getByLabel('Customer name').fill('Synthetic Walk-in Customer');
  await draft.getByLabel('Customer location').fill('Synthetic Walk-in City');
  await draft.getByLabel('Seller name').fill('Synthetic Automotive');
  await draft.getByLabel('Seller address').fill('123 Fixture Road, Test City');
  await draft.getByLabel('Seller contact').fill('sales@example.invalid');
  await draft.getByLabel('Amount INR 1').fill('1250000');
  await draft
    .getByLabel('Quotation terms')
    .fill('Synthetic walk-in quotation. Terms confirmed personally.');
  await page.screenshot({
    path: info.outputPath('quotation-manual-review.png'),
    fullPage: true,
  });
  await draft
    .getByRole('button', { name: 'Review quotation', exact: true })
    .click();
  await draft.getByRole('button', { name: 'Confirm and create PDF' }).click();
  await expect(draft).not.toBeVisible();
  const record = await db.quotationRequest.findFirstOrThrow({ where: { email } });
  expect(record.phone).toBe('9876500177');
  expect(record.registrationState).toBe('PY');
  expect(record.vehicleSnapshot).toMatchObject({
    slug: 'e2e-unpublished',
    colour: 'Ocean Blue',
  });
  const audit = await db.auditLog.findFirstOrThrow({
    where: { action: 'QUOTATION_CREATED_MANUAL', entityId: record.id },
  });
  expect(audit.userId).toBe(session.user.id);
  const revision = await db.quotationRevision.findFirstOrThrow({
    where: { requestId: record.id },
    orderBy: { number: 'desc' },
  });
  expect(revision.pdf.subarray(0, 5).toString()).toBe('%PDF-');
  expect(revision.snapshot).toMatchObject({ templateVersion: 5 });
  const pages = revision.pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g);
  expect(pages).toHaveLength(1);
  const row = page
    .getByRole('row')
    .filter({ has: page.getByText(email, { exact: true }) });
  await expect(row).toContainText('Unpublished');
  const downloadPromise = page.waitForEvent('download');
  await row.getByRole('button', { name: 'Download PDF' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toContain('quotation-');
  expect(await download.failure()).toBeNull();
  const options = await (
    await request.get(apiURL + '/quotations/vehicle-options?q=aster', { headers })
  ).json();
  expect(options[0]).toMatchObject({ slug: 'e2e-aster', live: true });
});

test('manual quotation creation is staff-only and validates customer details', async ({
  request,
}) => {
  const customer = await login(request, 'CUSTOMER');
  const payload = {
    vehicleSlug: 'e2e-aster',
    phone: '9876500178',
    email: 'manual-guard@e2e.invalid',
    consent: true,
  };
  const forbidden = await request.post(apiURL + '/quotations/manual', {
    headers: { Authorization: `Bearer ${customer.token}` },
    data: payload,
  });
  expect(forbidden.status()).toBe(403);
  const staff = await login(request, 'SALES_MANAGER');
  const headers = { Authorization: `Bearer ${staff.token}` };
  const badPhone = await request.post(apiURL + '/quotations/manual', {
    headers,
    data: { ...payload, phone: '12345' },
  });
  expect(badPhone.status()).toBe(400);
  const missingCar = await request.post(apiURL + '/quotations/manual', {
    headers,
    data: { ...payload, vehicleSlug: 'e2e-does-not-exist' },
  });
  expect(missingCar.status()).toBe(404);
  const noConsent = await request.post(apiURL + '/quotations/manual', {
    headers,
    data: { ...payload, consent: false },
  });
  expect(noConsent.status()).toBe(400);
});