# Deploying the API to Render

What this gives you: a permanent HTTPS address for the API, so the live
site stops asking for a Cloudflare tunnel that no longer exists.

Deploy from the branch `feat/deploy-api`. It is this branch (the deployed
website) plus the hosting fixes: Neon instead of a new database, uploads
in the Neon bucket instead of on a disk that gets wiped.

## Before you start

Have `D:\car\.env` open. Four values get pasted into Render by hand,
because they are secrets and do not belong in the repository:

| Render variable | Line in `.env` |
| --- | --- |
| `DATABASE_URL` | `DATABASE_URL` (the pooled one, host ends `-pooler...`) |
| `GOOGLE_CLIENT_ID` | `GOOGLE_CLIENT_ID` |
| `AWS_ACCESS_KEY_ID` | `AWS_ACCESS_KEY_ID` |
| `AWS_SECRET_ACCESS_KEY` | `AWS_SECRET_ACCESS_KEY` |

Everything else - region, bucket, endpoint, the JWT secret - the
blueprint sets or generates on its own.

## 1. Create the service

1. Sign in at <https://dashboard.render.com> and connect your GitHub
   account if it is not already.
2. **New +** → **Blueprint**.
3. Pick the repository `Karthikmvenkat/car`.
4. **Set the branch to `feat/deploy-api`.** This is the step people miss:
   Render defaults to the repository's default branch, which does not
   have the blueprint you want.
5. Render reads `render.yaml` and offers one service, `primedrive4u-api`.
6. It asks for the four values above. Paste them.
7. **Apply**.

The first build takes roughly ten minutes: it installs the workspace,
generates the Prisma client and compiles the API inside Docker. On boot
it runs `prisma migrate deploy`, which will report that the schema is
already up to date - the Neon database is already migrated.

## 2. Check it

Render gives the service a URL like
`https://primedrive4u-api.onrender.com`. Open:

- `/api/health` - should answer `{"status":"ok",...}`
- `/api/configurator/vehicles` - should list ten cars

In the service's logs you should see `Uploads served from bucket
'uploads'`. If it says nothing about a bucket, one of the two AWS keys
did not get pasted, and uploads will go to a disk that gets wiped.

## 3. Point the website at it

The site reads its API address at runtime, so this needs no rebuild.
Edit `apps/web/public/api-config.json`:

```json
{"api":"https://primedrive4u-api.onrender.com/api"}
```

Then deploy hosting (`firebase deploy --only hosting`, or however you
normally publish). The file is CDN-cached for an hour, but the site
requests it with a cache-busting query, so visitors pick up the change
on their next page load.

It must be `https`. The site is served over HTTPS and a browser blocks a
plain-HTTP request from an HTTPS page, which is also why the API cannot
be pointed at a laptop on your Wi-Fi.

## The one thing to know about the free plan

A free Render service sleeps after about fifteen minutes with no
traffic, and the next request takes roughly fifty seconds to wake it.
For a client demo that is the difference between "loading" and "broken".

Either open the site yourself a minute before the demo, or move the
service to Starter, about seven dollars a month, which does not sleep.
