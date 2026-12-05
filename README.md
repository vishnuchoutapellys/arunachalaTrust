# Arunachala Trust website

A static React, TypeScript, Vite and Tailwind CSS website. No database or backend is required.

## Run locally

```sh
npm install
npm run dev
```

Create a production build with `npm run build`, then preview it with `npm run preview`.

## Trust details and payments

Edit `src/config/trustConfig.ts` to update the Trust’s contact details, public site URL, UPI ID, bank details or approved QR image. Payment fields are intentionally blank. Confirm every payment value with the Trust before publishing. The current donation page directs visitors to request verified payment details and does not simulate a payment.

## Upload gallery photos in Admin

There is no gallery database. After the GitHub repository is connected to Vercel, open `https://your-domain/admin`. The maintainer enters the GitHub owner, repository and a fine-grained access token, selects a category, adds up to 12 approved photos, edits captions and publishes. The browser resizes them to WebP full images and thumbnails; the admin writes the files under `public/gallery/<year>/` and updates entries in `src/data/gallery.json` on the selected publish branch. If publish and target branches differ, Admin opens a pull request to the target branch. Merge that pull request to deploy.

Enter the repository as either separate values (`owner` + `repo`) or a full GitHub URL. The admin page now normalizes URL input automatically, but the owner name must still be exact (for example `vishnuchoutapellys`, not `vishnuchoutapelly`).
If your repository uses restrictive rulesets, set both a writable target branch and a writable existing publish branch in Admin. The uploader does not create branches automatically. Recommended setup: Target branch = `main`, Publish branch = `gallery-updates` (create it once in GitHub).
If token-based publishing is blocked by repository policy, use **Prepare manual package** in Admin. It generates optimized WebP files and an updated `src/data/gallery.json` package for manual repository upload and commit.
When direct Publish is blocked with 403, Admin automatically falls back to preparing the manual package.
Admin in Blob mode also supports editing photo title/category metadata and deleting unwanted uploaded photos.

### Vercel Blob mode (client-only uploads, no git steps)

Set `VITE_GALLERY_UPLOAD_MODE=blob` (default behavior in current code) and configure Vercel Blob so `/admin` uploads photos directly to Blob storage. Gallery page reads `/api/gallery-list`.

Required environment variable in Vercel:

- `BLOB_READ_WRITE_TOKEN` (server-side)

Pricing note: Vercel Blob has a Hobby free tier with usage limits. If limits are exceeded, paid usage applies per Vercel Blob pricing.

Local testing note: Blob API routes live under `api/` and are served by Vercel runtime, not plain Vite dev server. Use `npm run dev:vercel` for local upload testing. A `404` on `/api/gallery-upload` means the app was started with `npm run dev` instead of Vercel dev runtime.

Create a short-lived fine-grained GitHub token for this repository only. Grant **Contents: Read and write** and **Metadata: Read**. The token stays in the admin tab’s memory, is sent directly to `api.github.com`, and is not saved in browser storage or included in the site build. Disconnect or close/reload the page to clear it. Anyone who has a token with write access to this repository can publish photos.

The gallery has no database or gallery API. If the CMS is unavailable, photos and manifest entries can still be managed manually. Add optimized WebP thumbnails and full images to `public/gallery/` and add entries to `src/data/gallery.json`:

```json
[
  {
    "id": "annadanam-2026-001",
    "title": "A shared meal",
    "category": "Annadanam",
    "image": "/gallery/2026/annadanam-001.webp",
    "thumbnail": "/gallery/2026/thumbs/annadanam-001.webp",
    "alt": "Volunteers serving a community meal",
    "width": 1200,
    "height": 800
  }
]
```

The gallery only renders 12 thumbnails per page, lazy-loads them, offers category filters and opens a keyboard accessible lightbox. Keep thumbnails small (ideally under 150 KB) and full images reasonably compressed. After committing changes, Vercel can deploy the static gallery with the website.

## Forms

Forms use browser-side required-field, email and phone validation. They do not transmit or store personal information. If submissions should be delivered by email, connect a separately configured form provider or serverless endpoint and update the success behavior before publishing.

## Deployment and domain

Import the repository into Vercel; the build command is `npm run build` and output directory is `dist`. `vercel.json` rewrites React Router routes to the app shell. Set `VITE_SITE_URL` to the approved canonical domain at build time, and update `public/sitemap.xml` and `public/robots.txt` if the final domain differs from the current example.

The site includes a web manifest, app icons, favicon, robots file, sitemap, responsive layouts, route-level page metadata and an accessible 404 page. Its service worker caches the app shell and same-origin static assets; it skips gallery paths so large photo collections are not stored indefinitely.
