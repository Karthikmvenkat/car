import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { randomUUID } from 'node:crypto';
import {
  CreateQuotationDto,
  CreateQuotationRevisionDto,
} from '../src/modules/quotations/quotations.dto';
import {
  quotationTotal,
  normalizeQuotationImage,
} from '../src/modules/quotations/quotation-pdf';
const sharp: typeof import('sharp').default = require('sharp');
const request = () => ({
  requestKey: randomUUID(),
  vehicleSlug: 'synthetic-car',
  phone: '9876500001',
  email: 'quotation@example.invalid',
  consent: true,
});
const errors = (value: unknown) =>
  validate(
    plainToInstance(CreateQuotationDto, value, {
      enableImplicitConversion: true,
    }),
    { whitelist: true, forbidNonWhitelisted: true },
  );
describe('Quotation input and exact money rules', () => {
  it('normalizes uploaded car photos and strips metadata before snapshotting', async () => {
    const png = await sharp({
      create: { width: 800, height: 400, channels: 3, background: '#eeeeee' },
    })
      .png()
      .toBuffer();
    const image = await normalizeQuotationImage(
      'data:image/png;base64,' + png.toString('base64'),
    );
    const metadata = await sharp(
      Buffer.from(image.split(',')[1], 'base64'),
    ).metadata();
    expect(metadata.format).toBe('jpeg');
    expect(metadata.width).toBe(512);
    expect(metadata.height).toBe(256);
    expect(metadata.exif).toBeUndefined();
    expect(await normalizeQuotationImage('')).toBe('');
  });
  it.each([
    'https://example.invalid/car.jpg',
    'data:image/svg+xml;base64,PHN2Zz4=',
    'data:image/png;base64,YmFk',
  ])('rejects unsafe or invalid photo %s', async (image) => {
    await expect(normalizeQuotationImage(image)).rejects.toThrow();
  });
  it('accepts required contacts and explicit boolean consent', async () =>
    expect(await errors(request())).toHaveLength(0));
  it.each([
    { consent: 'true' },
    { consent: false },
    { phone: 9876500001 },
    { email: {} },
    { price: 100 },
    { userId: 'customer' },
    { phone: '123' },
    { requestKey: 'not-a-uuid' },
  ])(
    'rejects coercion, invalid contact and unauthorized fields %j',
    async (patch) =>
      expect((await errors({ ...request(), ...patch })).length).toBeGreaterThan(
        0,
      ),
  );
  it('calculates paise, including discounts, without floating point price arithmetic', () =>
    expect(
      quotationTotal([
        { label: 'Car', kind: 'CHARGE', amountPaise: 100050 },
        { label: 'Discount', kind: 'DISCOUNT', amountPaise: 25 },
      ]),
    ).toEqual({
      chargesPaise: 100050,
      discountsPaise: 25,
      totalPaise: 100025,
    }));
  it.each([0, -1, 1.25, Number.MAX_SAFE_INTEGER, 2000000001])(
    'rejects invalid final/line amount %s',
    (amount) =>
      expect(() =>
        quotationTotal([{ label: 'Car', kind: 'CHARGE', amountPaise: amount }]),
      ).toThrow(),
  );
  it('rejects over-discount, aggregate cap, excess rows and unknown kind', () => {
    for (const items of [
      [
        { kind: 'CHARGE', amountPaise: 100 },
        { kind: 'DISCOUNT', amountPaise: 101 },
      ],
      [
        { kind: 'CHARGE', amountPaise: 2000000000 },
        { kind: 'CHARGE', amountPaise: 1 },
      ],
      Array.from({ length: 21 }, () => ({ kind: 'CHARGE', amountPaise: 1 })),
      [{ kind: 'OTHER', amountPaise: 100 }],
    ])
      expect(() => quotationTotal(items as any)).toThrow();
  });
  it('does not coerce a reviewed flag or nested amount', async () => {
    const dto = plainToInstance(
      CreateQuotationRevisionDto,
      {
        expectedVersion: '0',
        reviewed: 'true',
        items: [{ label: 'Car', kind: 'CHARGE', amountPaise: '100' }],
      },
      { enableImplicitConversion: true },
    );
    const result = await validate(dto);
    expect(result.map((x) => x.property)).toEqual(
      expect.arrayContaining(['expectedVersion', 'reviewed', 'items']),
    );
  });
});
