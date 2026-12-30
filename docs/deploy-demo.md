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
3. It will ask for the values marked `sync: false`, all of them already in
   your `.env`:
   - `DATABASE_URL` — the Neon pooled connection string.
   - `GOOGLE_CLIENT_ID`
   - `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` — the Neon object
     storage credentials.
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

**Uploaded images now survive a restart.** `StorageService` writes to the
Neon object storage bucket `uploads` whenever the `AWS_*` variables are
set, and to local disk otherwise, so development is unchanged. The API
serves `/uploads/<key>` itself, streaming from the bucket, so the URLs
already in the database keep working and the bucket stays private.

The 11 files that existed only on your Windows machine have been copied
into the bucket, so the published vehicles keep their images.

**The catalogue is ten real cars**, each with manufacturer colour
photographs: Swift, i20, Glanza, Sonet, Kiger, Taigun, XUV 3XO, Kylaq and
two Amaze variants. The sixteen Audi rows left by bulk and end-to-end test
runs are archived, not deleted, so they can be brought back by setting
their status.

`scripts/curate-catalogue.cjs` is what did it, and can be run again after
a database reset. It reports by default and changes nothing without
`--apply`.

One price is wrong: the 2024 Honda Amaze VX is listed at Rs 17,00,000,
which is roughly twice what an Amaze costs. The 2025 Amaze V beside it at
Rs 7,99,000 is right. Worth correcting in the admin before a client sees
both.

The photographs are hot-linked from the manufacturers and from CarDekho,
which is how the web app has always served them. That is fine for a demo
and is a question to settle before launch, not a thing this changed.

## 4. Point the app at it

The app reads the catalogue over HTTP now. The URL is compiled in, from
`apps/mobile/config/<env>.json`, so it is set at build time:

```json
{ "API_BASE_URL": "https://<service>.onrender.com/api" }
```

`staging.json` currently names `staging-api.primedrive4u.com`, which does
not exist. Until it is changed the app shows "Could not reach the
catalogue" with a Try again button - which is correct behaviour, not a
bug, but it is not a demo.

CI builds the APK from `staging.json`, so changing that file is what makes
the next APK talk to the deployed API.

## What this does not fix

- **Ratings in the app.** The catalogue carries no owner ratings, so the
  star row is hidden rather than showing 0.0. Several cars are also missing
  an engine size or mileage figure; those lines are left out rather than
  printed as a dash.
- **Vendors.** The `Role` enum has no vendor or dealer, and `Vehicle` has no
  owner column. The `/uploads/vendors/<id>/` paths in the database came from
  a seeding script, not from a vendor feature.
- **`/vehicles/[slug]`.** Pre-built from a hard-coded list with
  `dynamicParams = false`, so anything new 404s there. The listing links to
  `/configurator?vehicle=<slug>` instead, which works, but old links and the
  sitemap still point at the dead route.
