# Deploying the API for a client demo

What this gets you: a car added in the admin appears on primedrive4u.com
without a rebuild. The Flutter app is **not** included — it still reads a
catalogue compiled into the binary and reaches no API at all.

Everything below is free. Nothing here needs the hosting you were about to
buy.

## What is already true

- **Database** — Neon, `ap-southeast-1` (Singapore), already holds the
  catalogue. Migration history is intact and up to date, so
  `prisma migrate deploy` is a no-op on first boot rather than a risk.
- **Admin** — `apps/web/app/admin`, part of the same build as the public
  site, talks to the API from the browser.
- **Website listing** — a client component calling `/api/configurator/vehicles`
  on every load. New cars appear without a rebuild.
- **Verified locally against Neon**: the API boots, connects, answers
  `/api/health`, and returns the 10 published vehicles.

## 1. Deploy the API on Render

`render.yaml` in the repository root is the blueprint. It uses Docker
(`apps/api/Dockerfile`), sits in **singapore** beside the database, and
runs migrations before starting.

1. Sign in at dashboard.render.com and choose **New → Blueprint**.
2. Point it at the `Karthikmvenkat/car` repository. It reads `render.yaml`.
3. It will ask for the two values marked `sync: false`:
   - `DATABASE_URL` — the Neon pooled connection string from your `.env`.
   - `GOOGLE_CLIENT_ID` — the same value as in your `.env`.
   `JWT_SECRET` is generated for you. Do not reuse the development one.
4. Deploy. First build takes about five minutes.
5. Check `https://<service>.onrender.com/api/health` returns
   `{"status":"ok"}`.

CORS needs no change: `main.ts` already allows `*.onrender.com`,
`*.koyeb.app`, `*.vercel.app` and `FRONTEND_URL`, which the blueprint sets
to `https://primedrive4u.com`.

## 2. Point the website at it

`NEXT_PUBLIC_API_URL` is read at **build time**, not run time, so this is a
rebuild, not a settings change.

```
NEXT_PUBLIC_API_URL=https://<service>.onrender.com/api
```

Set it wherever the site is built, rebuild, and redeploy `apps/web/out`.

Asset URLs need nothing: `assetUrl()` resolves `/uploads/...` against the
API origin, and passes absolute URLs through untouched.

## 3. Before the client is in the room

**The free instance sleeps after 15 minutes idle and takes roughly 50
seconds to wake.** Open the site yourself a minute before the demo. If that
is too fragile, Render's Starter instance is about $7/month and does not
sleep; everything else here stays free.

**Uploaded images do not survive a restart.** `StorageService` writes to
local disk, which every free host wipes. The 10 published vehicles point at
`/uploads/vendors/...` files that exist only on your Windows machine, so
they will 404 once deployed. Two ways out:

- Short term: re-add the images through the admin after deploying. They
  will last through a demo session, and vanish the next time the instance
  sleeps or redeploys.
- Properly: point `StorageService` at the Neon object storage bucket you
  already have (`AWS_ENDPOINT_URL_S3` in `.env`, same Singapore region).
  Roughly half a day, and it ends the problem for good.

**The current catalogue is test data.** The 10 published rows are bulk
fixtures - "Audi Q8 55, Bulk Valid Variant" and similar - with 15 KB
placeholder PNGs. Worth replacing with real cars before showing anyone.

## What this does not fix

- **The app.** `catalog_providers.dart` returns `SampleCatalog.cars`;
  `AppEnv.apiBaseUrl` is declared and never read. Nothing an admin does can
  reach the app until it has an API client.
- **Vendors.** The `Role` enum has no vendor or dealer, and `Vehicle` has no
  owner column. The `/uploads/vendors/<id>/` paths in the database came from
  a seeding script, not from a vendor feature.
- **`/vehicles/[slug]`.** Pre-built from a hard-coded list with
  `dynamicParams = false`, so anything new 404s there. The listing links to
  `/configurator?vehicle=<slug>` instead, which works, but old links and the
  sitemap still point at the dead route.
