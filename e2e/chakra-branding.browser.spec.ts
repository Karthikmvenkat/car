import { test, expect, browserLogin } from './support/fixtures';

test('PrimeDrive4U logo and readable green theme appear on website and admin', async ({ page, request }, info) => {
  await page.goto('/');
  await expect(page).toHaveTitle('PrimeDrive4U — Your Automotive Partner');
  const logo = page.getByRole('navigation', { name: 'Main navigation' }).getByAltText('PrimeDrive4U', { exact: true });
  await expect(logo).toBeVisible();
  await expect.poll(() => logo.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute('href', '/branding/primedrive-icon.svg');
  expect(await page.locator('body').evaluate(element => getComputedStyle(element).backgroundColor)).toBe('rgb(245, 247, 239)');
  const button = page.getByRole('link', { name: 'Explore cars' });
  const colours = await button.evaluate(element => {
    const style = getComputedStyle(element);
    return { foreground: style.color, background: style.backgroundColor };
  });
  expect(colours.background).toBe('rgb(95, 119, 22)');
  function luminance(rgb: string) {
    const channels = rgb.match(/\d+/g)!.slice(0, 3).map(Number).map(value => value / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  }
  const values = [luminance(colours.foreground), luminance(colours.background)].sort((a, b) => b - a);
  expect((values[0] + 0.05) / (values[1] + 0.05)).toBeGreaterThanOrEqual(4.5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath('chakra-website.png') });
  await page.goto('/admin/login');
  await expect(page.getByAltText('PrimeDrive4U', { exact: true })).toBeVisible();
  await expect(page).toHaveTitle('PrimeDrive4U Admin');
  await browserLogin(page, request, 'SUPER_ADMIN');
  await page.goto('/admin');
  if (info.project.name === 'mobile-chromium') await page.getByRole('button', { name: 'Toggle sidebar' }).click();
  await expect(page.locator('#admin-sidebar').getByAltText('PrimeDrive4U', { exact: true })).toBeVisible();
  expect(await page.locator('#admin-sidebar').evaluate(element => getComputedStyle(element).backgroundColor)).toBe('rgb(35, 48, 29)');
  await page.screenshot({ path: info.outputPath('chakra-admin.png') });
});
