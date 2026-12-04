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

There is no gallery database. After the GitHub repository is connected to Vercel, open `https://your-domain/admin`. The maintainer enters the GitHub owner, repository and a fine-grained access token, selects a category, adds up to 12 approved photos, edits captions and publishes. The browser resizes them to WebP full images and thumbnails; the admin writes both the files under `public/gallery/<year>/` and entries in `src/data/gallery.json` in one Git commit. Vercel then deploys that commit automatically.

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
