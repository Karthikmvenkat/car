/**
 * Bring the catalogue to a state worth showing: every real car published
 * with manufacturer photographs, and the test fixtures out of sight.
 *
 * The fixtures are the rows left behind by bulk and end-to-end test runs -
 * "Audi Q8 55, Bulk Valid Variant" and the like. They are recognised by
 * their slug or variant, and they are archived rather than deleted, so
 * nothing is lost and the change can be undone by setting the status back.
 *
 * Photographs come from the same lookup the admin's own button uses, so
 * this is the bulk form of a thing the product already does, not a second
 * way of doing it. Cars that already have photographs are left alone.
 *
 * Two gates decide whether a car is on the site: `status` must be
 * AVAILABLE and `publicationStatus` must be PUBLISHED. Setting only one
 * leaves the car invisible with no error to say why.
 *
 *   node scripts/curate-catalogue.cjs            # report, change nothing
 *   node scripts/curate-catalogue.cjs --apply    # make the changes
 *
 * Needs DATABASE_URL, and the API built (npm run build:api) because it
 * borrows the compiled photo lookup.
 */
const path = require('path');
const { createRequire } = require('module');

const root = path.resolve(__dirname, '..');
const rq = createRequire(path.join(root, 'package.json'));
const rqApi = createRequire(path.join(root, 'apps/api/package.json'));
const { PrismaClient } = rq('@prisma/client');
const { discoverManufacturerPhotos } = rqApi(
  path.join(root, 'apps/api/dist/modules/configurator/images/manufacturer-photos.js'),
);
const { buildRenderingParameters } = rqApi(
  path.join(root, 'apps/api/dist/modules/configurator/colours/colour-presets.js'),
);

const APPLY = process.argv.includes('--apply');
const say = (s) => console.log(s);
const verb = (done, would) => (APPLY ? done : would);

/** A row left behind by a test run rather than entered as a real car. */
const isFixture = (v) => /bulk|e2e/i.test(v.slug) || /bulk|e2e/i.test(v.variant || '');

async function main(prisma) {
  const vehicles = await prisma.vehicle.findMany({
    select: {
      id: true, slug: true, variant: true, year: true, status: true,
      publicationStatus: true,
      brand: { select: { name: true } },
      model: { select: { name: true } },
      colours: { select: { renderingParameters: true } },
    },
  });
  const real = vehicles.filter((v) => !isFixture(v));
  const fixtures = vehicles.filter(isFixture);
  say(`${real.length} real cars, ${fixtures.length} test fixtures\n`);

  say('photographs');
  for (const v of real) {
    const have = v.colours.filter((c) => c.renderingParameters?.imageUrl).length;
    if (have) {
      say(`  ${v.slug}: ${have} already`);
      continue;
    }
    const found = await lookUpPhotos(v);
    if (!found.length) continue;
    say(`  ${verb('set', 'would set')} ${found.length} colours on ${v.slug}`);
    if (APPLY) await writeColours(prisma, v.id, found);
  }

  say('\nshow the real cars');
  await move(prisma, real, { status: 'AVAILABLE', publicationStatus: 'PUBLISHED' });

  say('\nhide the fixtures');
  await move(prisma, fixtures, { status: 'ARCHIVED', publicationStatus: 'UNPUBLISHED' });
}

async function lookUpPhotos(v) {
  try {
    const r = await discoverManufacturerPhotos(v.brand.name, v.model.name, v.year);
    const found = (r.colours || []).filter((c) => c.imageUrl);
    if (!found.length) say(`  ${v.slug}: none found - ${r.message}`);
    return found;
  } catch (err) {
    say(`  ${v.slug}: lookup failed - ${err.message}`);
    return [];
  }
}

function writeColours(prisma, vehicleId, found) {
  const rows = found.map((c, sortOrder) => {
    const finish = c.finish || 'metallic';
    return {
      name: c.name.trim(),
      manufacturerPaintCode: c.manufacturerPaintCode?.trim() || null,
      previewHex: String(c.previewHex).toLowerCase(),
      finish,
      availabilityStatus: c.availabilityStatus || 'UNVERIFIED',
      renderingParameters: {
        ...buildRenderingParameters(c.previewHex, finish),
        finish,
        imageUrl: c.imageUrl,
      },
      sortOrder,
    };
  });
  return prisma.$transaction([
    prisma.vehicleColour.deleteMany({
      where: { vehicleId, name: { notIn: rows.map((r) => r.name) } },
    }),
    ...rows.map((r) =>
      prisma.vehicleColour.upsert({
        where: { vehicleId_name: { vehicleId, name: r.name } },
        create: { vehicleId, ...r },
        update: r,
      }),
    ),
    // The listing picks the first colour's photograph, so the headline
    // colour and that photograph have to agree.
    prisma.vehicle.update({ where: { id: vehicleId }, data: { exteriorColor: rows[0].name } }),
  ]);
}

async function move(prisma, vehicles, data) {
  const stale = vehicles.filter(
    (v) => v.status !== data.status || v.publicationStatus !== data.publicationStatus,
  );
  for (const v of stale) say(`  ${verb('moved', 'would move')} ${v.slug}`);
  if (!stale.length) say('  nothing to change');
  if (!APPLY || !stale.length) return;
  await prisma.vehicle.updateMany({
    where: { id: { in: stale.map((v) => v.id) } },
    data: { ...data, publishedAt: data.publicationStatus === 'PUBLISHED' ? new Date() : null },
  });
}

const prisma = new PrismaClient();
main(prisma)
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
