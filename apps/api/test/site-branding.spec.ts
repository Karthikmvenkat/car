import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SaveSiteBrandingDto } from '../src/modules/site-branding/site-branding.dto';
import { normalizeBrandIcon } from '../src/modules/site-branding/site-branding.service';
const sharp: typeof import('sharp').default = require('sharp');
describe('Site branding input and safe icon normalization', () => {
  it('produces a bounded metadata-free PNG for browser/admin icons', async () => {
    const png = await sharp({
      create: { width: 640, height: 360, channels: 3, background: '#2266ee' },
    })
      .png()
      .toBuffer();
    const normalized = await normalizeBrandIcon(
      'data:image/png;base64,' + png.toString('base64'),
    );
    const metadata = await sharp(normalized!).metadata();
    expect(metadata).toMatchObject({ format: 'png', width: 128, height: 128 });
    expect(metadata.exif).toBeUndefined();
    expect(metadata.xmp).toBeUndefined();
    expect(await normalizeBrandIcon('')).toBeNull();
  });
  it.each([
    'https://example.invalid/icon.png',
    'data:image/svg+xml;base64,PHN2Zz4=',
    'data:image/png;base64,YmFk',
  ])('rejects unsafe or invalid icon input %s', async (value) => {
    await expect(normalizeBrandIcon(value)).rejects.toThrow();
  });
  it.each([
    { expectedVersion: '0' },
    { siteName: 123 },
    { websiteTitle: {} },
    { adminTitle: '\n' },
    { iconDataUrl: null },
    { actorId: 'forbidden' },
  ])(
    'does not coerce or accept unauthorized branding fields %j',
    async (patch) => {
      const dto = plainToInstance(
        SaveSiteBrandingDto,
        {
          expectedVersion: 0,
          siteName: 'Synthetic',
          websiteTitle: 'Synthetic cars',
          adminTitle: 'Synthetic admin',
          ...patch,
        },
        { enableImplicitConversion: true },
      );
      expect(
        (await validate(dto, { whitelist: true, forbidNonWhitelisted: true }))
          .length,
      ).toBeGreaterThan(0);
    },
  );
});
