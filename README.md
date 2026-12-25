# VÉRA STUDIO showroom

A responsive fashion editorial catalogue and owner workspace. The initial 29 products, prices, descriptions, reference codes and attributes are fictional. Stock photographs are illustrative and do not represent actual merchandise.

The main navigation contains Home, Collections, New Arrivals, Our Story and Contact Us. Catalogue search and filters update as visitors type or select options. The demo applies 28% off to regular pieces and 32% off to the Crimson Bridal Couture Lehenga spotlight directly below the homepage hero. Prices are calculated from the list price in INR.

## Run locally

Install Node.js 22.13 or later. The application uses Node’s built-in SQLite module and has no third-party runtime packages.

From this directory run

~~~powershell
npm run setup
npm start
~~~

Setup creates a private local `.env` with a randomly generated owner password. Keep it private. Open http://localhost:3000 and use **Owner dashboard** in the footer to sign in at `/admin`. Setup leaves an existing `.env` unchanged.

## Build and verify

~~~powershell
npm test
npm run build
node dist/src/server.js
~~~

The build copies the application and its local assets to `dist/`. Environment variables must be supplied to the built server. The root local `.env` is not copied into the build. For a local production-build check, set `ADMIN_PASSWORD` in the process environment and use a separate `DATA_DIR` if you want an isolated catalogue. Production HTTPS deployments should set `NODE_ENV=production`.

The test suite starts a temporary server and database, exercises public routes and owner catalogue changes, checks image uploads and restart persistence, then removes its temporary test data.

## Storage and deployment

The database and uploaded images live in `data/` by default. Set `DATA_DIR` to an absolute path on persistent storage in deployment. The directory contains `catalogue.sqlite` and `uploads/`. The SQLite database uses write-ahead logging. Stop the application before copying the complete data directory for a consistent backup. Restore the directory on the same storage and restart the application.

Run one application instance per SQLite database on a persistent local disk. Ephemeral serverless filesystems and independently scaled instances are unsuitable for this storage arrangement. For multi-instance hosting, migrate the catalogue and uploads to a shared database and object storage first.

### Vercel

The Vercel adapter serves the existing Node.js application through a Node.js function and keeps static assets in `public/`. Vercel's function filesystem is temporary: the starter catalogue is seeded for new instances, and owner edits, sessions and uploaded images are not durable across instance restarts or separate instances. Use this deployment for a public demo only; connect durable database and object storage before relying on the owner workspace for live catalogue management.

The database defaults to a temporary directory on Vercel. Configure `ADMIN_PASSWORD` and `SITE_URL` in the Vercel project's private environment variables. Keep `INDEX_SITE` unset or `false` until demo content has been replaced and approved.

Configure the following in the hosting environment.

| Setting | Purpose |
| --- | --- |
| `ADMIN_PASSWORD` | Required owner password. Generate and store it privately. No default password is shipped. |
| `DATA_DIR` | Absolute persistent directory for the database and uploads. |
| `SITE_URL` | Public origin such as `https://your-domain.example`, with no trailing slash. Used for canonical URLs, sitemap and enquiry links. |
| `NODE_ENV` | Set to `production` behind HTTPS to use secure session cookies. |
| `HOST` | Bind address. Defaults to `127.0.0.1`. Set `0.0.0.0` if required by the host. |
| `PORT` | HTTP port. Defaults to 3000. |
| `INDEX_SITE` | Defaults to no indexing. Set to `true` after replacing and approving demo content. |

Use a hosting provider with HTTPS termination and persistent storage. Supply environment variables through the host’s private configuration. No payment, shipping, customer accounts or order processing are included.

## Business information

Edit `business.json` and restart the server. For a built deployment, rebuild or update the deployed copy of this file. Fields cover the name, brand line, tagline, logo image path, phone, WhatsApp number, address, city, hours, Instagram URL, Maps URL and showroom image path. Empty contact fields hide their actions. Use an international WhatsApp number including country code. Use complete HTTPS URLs for Instagram and Maps. Use a local image path for the logo and showroom photo when possible.

The `demo` flag controls general demo labels. Before launching, replace or hide the fictional products, replace illustrative stock imagery with approved product photography and configure real business information. Then set `demo` to `false` and enable indexing when ready. Demo product pages remain noindex and are excluded from the product sitemap. Set `SITE_URL` to the public origin for canonical URLs, social previews and the sitemap. The campaign and editorial images are in `public/media/`. See [IMAGE-CREDITS.md](IMAGE-CREDITS.md) for sources and usage notes.

## Owner instructions

See [OWNER-GUIDE.md](OWNER-GUIDE.md).
