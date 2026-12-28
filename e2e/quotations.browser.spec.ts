import { test, expect, apiURL, browserLogin } from './support/fixtures';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

test('staff save, edit and reuse common quotation details without changing old PDFs', async ({
  page,
  request,
  db,
}, info) => {
  const session = await browserLogin(page, request, 'SALES_MANAGER');
  const headers = { Authorization: `Bearer ${session.token}` };
  const email = `common-${info.project.name}@e2e.invalid`;
  const created = await request.post(apiURL + '/quotations', {
    data: {
      requestKey: crypto.randomUUID(),
      vehicleSlug: 'e2e-aster',
      phone: '9876500155',
      email,
      consent: true,
    },
  });
  expect(created.status()).toBe(201);
  const { reference } = await created.json();
  await page.goto('/admin/quotations');
  await page
    .getByRole('button', { name: 'Common quotation details', exact: true })
    .click();
  const common = page.getByRole('dialog', {
    name: 'Common quotation details',
    exact: true,
  });
  await common
    .getByLabel('Company name', { exact: true })
    .fill('Synthetic reusable company');
  await common
    .getByLabel('Company address', { exact: true })
    .fill('Synthetic reusable address');
  await common
    .getByLabel('Company contact', { exact: true })
    .fill('shared@example.invalid');
  await common
    .getByLabel('Banking credentials', { exact: true })
    .fill('SYNTHETIC BANK ONE');
  await common
    .getByLabel('Company registration details')
    .fill('SYNTHETIC REGISTRATION');
  await common
    .getByLabel('Default quotation terms')
    .fill('Synthetic reusable quotation terms');
  await common.getByLabel('Default validity in days').fill('14');
  await common
    .getByRole('button', { name: 'Save common details', exact: true })
    .click();
  await expect(common.getByRole('status')).toContainText(
    'Common details saved',
  );
  await common
    .getByRole('button', { name: 'Close common quotation details' })
    .click();
  await page.reload();
  await page
    .getByRole('row')
    .filter({ has: page.getByText(email, { exact: true }) })
    .getByRole('button', { name: 'Prepare quotation' })
    .click();
  const draft = page.getByRole('dialog', {
    name: 'Prepare quotation',
    exact: true,
  });
  await expect(draft.getByLabel('Seller name', { exact: true })).toHaveValue(
    'Synthetic reusable company',
  );
  await expect(draft.getByLabel('Seller contact', { exact: true })).toHaveValue(
    'shared@example.invalid',
  );
  await expect(
    draft.getByLabel('Banking credentials', { exact: true }),
  ).toHaveValue('SYNTHETIC BANK ONE');
  await expect(draft.getByLabel('Valid through')).toHaveValue(
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  );
  await draft.getByLabel('Customer name').fill('Synthetic new customer');
  await draft.getByLabel('Customer location').fill('Synthetic new location');
  await draft.getByLabel('Amount INR 1').fill('12345.67');
  await draft
    .getByRole('button', { name: 'Review quotation', exact: true })
    .click();
  await draft.getByRole('button', { name: 'Confirm and create PDF' }).click();
  await expect(draft).not.toBeVisible();
  const revision = await db.quotationRevision.findFirstOrThrow({
    where: { requestId: reference },
  });
  await page
    .getByRole('button', { name: 'Common quotation details', exact: true })
    .click();
  await common
    .getByLabel('Banking credentials', { exact: true })
    .fill('SYNTHETIC BANK TWO');
  await common
    .getByRole('button', { name: 'Save common details', exact: true })
    .click();
  await expect(common.getByRole('status')).toContainText(
    'Common details saved',
  );
  await common
    .getByRole('button', { name: 'Close common quotation details' })
    .click();
  const savedCommon = await (
    await request.get(apiURL + '/quotations/settings', { headers })
  ).json();
  expect(savedCommon.bankingDetails).toBe('SYNTHETIC BANK TWO');
  await page
    .getByRole('row')
    .filter({ has: page.getByText(email, { exact: true }) })
    .getByRole('button', { name: 'Prepare quotation' })
    .click();
  await expect(
    draft.getByLabel('Banking credentials', { exact: true }),
  ).toHaveValue('SYNTHETIC BANK ONE');
  await draft
    .getByRole('button', { name: 'Apply saved common details', exact: true })
    .click();
  await expect(
    draft.getByLabel('Banking credentials', { exact: true }),
  ).toHaveValue('SYNTHETIC BANK TWO');
  await expect(draft.getByLabel('Customer name')).toHaveValue(
    'Synthetic new customer',
  );
  await expect(draft.getByLabel('Amount INR 1')).toHaveValue('12345.67');
  const original = await db.quotationRevision.findUniqueOrThrow({
    where: { id: revision.id },
  });
  expect(original.pdf.equals(revision.pdf)).toBe(true);
  expect(original.snapshot).toMatchObject({
    bankingDetails: 'SYNTHETIC BANK ONE',
  });
});

test('quotation submits without randomUUID on HTTP LAN browsers', async ({
  page,
  db,
}, info) => {
  await page.addInitScript(() => {
    Object.defineProperty(window.crypto, 'randomUUID', {
      value: undefined,
      configurable: true,
    });
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const email = `lan-quotation-${info.project.name}@e2e.invalid`;
  await page.goto('/configurator?vehicle=e2e-aster');
  await expect(page.evaluate(() => typeof crypto.randomUUID)).resolves.toBe(
    'undefined',
  );
  for (let attempt = 0; attempt < 2; attempt++) {
    await page
      .getByRole('button', { name: 'Request Quotation →' })
      .click();
    const dialog = page.getByRole('dialog', { name: 'Request a quotation' });
    await dialog.getByLabel('Registration state').selectOption('TN');
    await dialog.getByLabel('Phone number').fill('9876500199');
    await dialog.getByLabel('Email address').fill(email);
    await dialog.getByLabel(/I agree to be contacted/).check();
    await dialog
      .getByRole('button', { name: 'Submit quotation request' })
      .click();
    await expect(dialog).toContainText('Our team will contact you soon.');
    await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  }
  const records = await db.quotationRequest.findMany({ where: { email } });
  expect(records).toHaveLength(1);
  expect(records[0].registrationState).toBe('TN');
  expect(records[0].requestKey).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
  expect(errors).toEqual([]);
});

test('quotation request, staff preparation, review and private PDF download', async ({
  page,
  request,
  db,
}, info) => {
  const phone = info.project.name.startsWith('mobile')
    ? '9876500102'
    : '9876500101';
  const email = `quotation-${info.project.name}@e2e.invalid`;
  await page.goto('/configurator?vehicle=e2e-aster');
  await page
    .getByRole('button', { name: 'Request Quotation →' })
    .click();
  const dialog = page.getByRole('dialog', { name: 'Request a quotation' });
  await dialog.getByLabel('Registration state').selectOption('PY');
  await dialog.getByLabel('Phone number').fill(phone);
  await dialog.getByLabel('Email address').fill(email);
  await dialog.getByLabel(/I agree to be contacted/).check();
  await page.screenshot({
    path: info.outputPath('quotation-customer-popup.png'),
    fullPage: true,
  });
  await dialog
    .getByRole('button', { name: 'Submit quotation request' })
    .click();
  await expect(dialog).toContainText('Our team will contact you soon.');
  const record = await db.quotationRequest.findFirstOrThrow({
    where: { email },
  });
  expect(record.phone).toBe(phone);
  expect(record.registrationState).toBe('PY');
  const session = await browserLogin(page, request, 'SALES_MANAGER');
  await page.goto('/admin/quotations');
  await expect(
    page.getByRole('heading', { name: 'Requested quotations' }),
  ).toBeVisible();
  const row = page.getByRole('row').filter({ has: page.getByText(email, { exact: true }) });
  await expect(row).toContainText('Aster');
  await page.screenshot({
    path: info.outputPath('quotation-admin-rows.png'),
    fullPage: true,
  });
  await row.getByRole('button', { name: 'Prepare quotation' }).click();
  await page.getByLabel('Customer name').fill('Synthetic Customer');
  await page.getByLabel('Customer location').fill('Synthetic City');
  await page.getByLabel('Seller name').fill('Synthetic Automotive');
  await page.getByLabel('Seller address').fill('123 Fixture Road, Test City');
  await page.getByLabel('Seller contact').fill('sales@example.invalid');
  await page
    .getByLabel('Banking credentials', { exact: true })
    .fill('Synthetic bank account: TEST-ONLY-NOT-PAYABLE');
  await page
    .getByLabel('Company registration details')
    .fill('Synthetic registration: TEST-ONLY');
  await page.getByLabel(/Car photo for quotation/).setInputFiles({
    name: 'synthetic-car.png',
    mimeType: 'image/png',
    buffer: await readFile(
      join(process.env.CAR_E2E_ARTIFACT_DIR!, 'public-assets', 'e2e-car.png'),
    ),
  });
  await expect(page.getByAltText('Quotation car photo')).toBeVisible();
  await page.getByLabel('Amount INR 1').fill('1000000.50');
  await page
    .getByLabel('Quotation terms')
    .fill(
      'Synthetic quotation. Availability and final terms confirmed personally.',
    );
  await page
    .getByRole('button', { name: 'Review quotation', exact: true })
    .click();
  await expect(
    page.getByRole('dialog', { name: 'Prepare quotation' }),
  ).toContainText('10,00,000.50');
  await page.screenshot({
    path: info.outputPath('quotation-admin-review.png'),
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Confirm and create PDF' }).click();
  await expect(page.locator('main').getByRole('status')).toContainText(
    'Quotation revision created',
  );
  await page
    .getByRole('row')
    .filter({ has: page.getByText(email, { exact: true }) })
    .getByRole('button', { name: 'Prepare quotation' })
    .click();
  await expect(page.getByLabel('Amount INR 1')).toHaveValue('1000000.50');
  await page.getByLabel('Customer name').fill('Revised Synthetic Customer');
  await page
    .getByRole('button', { name: 'Review quotation', exact: true })
    .click();
  await page.getByRole('button', { name: 'Confirm and create PDF' }).click();
  await expect(page.getByRole('row').filter({ has: page.getByText(email, { exact: true }) })).toContainText(
    'Revision 2',
  );
  const downloadPromise = page.waitForEvent('download');
  await page
    .getByRole('row')
    .filter({ has: page.getByText(email, { exact: true }) })
    .getByRole('button', { name: 'Download PDF' })
    .click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toContain('quotation-');
  expect(await download.failure()).toBeNull();
  const saved = await db.quotationRevision.findFirstOrThrow({
    where: { requestId: record.id },
    orderBy: { number: 'desc' },
  });
  expect(saved.number).toBe(2);
  expect(saved.totalPaise).toBe(100000050);
  expect(saved.snapshot).toMatchObject({
    templateVersion: 5,
    bankingDetails: 'Synthetic bank account: TEST-ONLY-NOT-PAYABLE',
    companyRegistration: 'Synthetic registration: TEST-ONLY',
    vehicleImageDataUrl: expect.stringMatching(/^data:image\/jpeg;base64,/),
  });
  expect(saved.pdf.subarray(0, 5).toString()).toBe('%PDF-');
  expect(
    (
      await request.get(
        `${apiURL}/quotations/${record.id}/revisions/${saved.id}/pdf`,
      )
    ).status(),
  ).toBe(401);
  const response = await request.get(
    `${apiURL}/quotations/${record.id}/revisions/${saved.id}/pdf`,
    { headers: { Authorization: `Bearer ${session.token}` } },
  );
  expect(response.status()).toBe(200);
  expect(response.headers()['cache-control']).toContain('no-store');
});

test('quotation popup validates phone and closes with Escape without creating a request', async ({
  page,
  db,
}, info) => {
  const email = `invalid-quotation-${info.project.name}@e2e.invalid`;
  await page.goto('/configurator?vehicle=e2e-aster');
  await page
    .getByRole('button', { name: 'Request Quotation →' })
    .click();
  const dialog = page.getByRole('dialog', { name: 'Request a quotation' });
  await dialog.getByLabel('Registration state').selectOption('BH');
  await dialog.getByLabel('Phone number').fill('123');
  await dialog.getByLabel('Email address').fill(email);
  await dialog.getByLabel(/I agree to be contacted/).check();
  await dialog
    .getByRole('button', { name: 'Submit quotation request' })
    .click();
  await expect(dialog.getByRole('alert')).toContainText('valid Indian mobile');
  expect(await db.quotationRequest.count({ where: { email } })).toBe(0);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Request Quotation →' }),
  ).toBeFocused();
});

test('quotation staff screen denies analysts without fetching customer records', async ({
  page,
  request,
}) => {
  const reads: string[] = [];
  page.on('request', (req) => {
    if (req.url().startsWith(apiURL + '/quotations')) reads.push(req.url());
  });
  await browserLogin(page, request, 'ANALYST');
  await page.goto('/admin/quotations');
  await expect(
    page.getByText('You do not have access to quotation requests.'),
  ).toBeVisible();
  expect(reads).toEqual([]);
  await expect(
    page.locator('#admin-sidebar').getByRole('link', {
      name: 'Requested quotations',
      exact: true,
      includeHidden: true,
    }),
  ).toHaveCount(0);
});
