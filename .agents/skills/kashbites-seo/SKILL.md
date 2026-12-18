---
name: kashbites-seo
description: Manage, add, or update SEO metadata, keywords, robots.txt, sitemap.xml, canonical tags, JSON-LD structured data, and pre-rendered HTML shells for KashBites storefront pages. Use whenever adding a new page, editing titles/meta descriptions/keywords, fixing SEMrush/crawler issues, or updating sitemap/robots rules.
---

# KashBites SEO Skill

This skill defines the standard SEO architecture and workflow for KashBites (`https://kashbites.com`) so every route stays crawlable and passes audits (including non-JS crawlers like SEMrush with JS rendering disabled).

---

## Architecture & File Map

| Purpose | File |
| :--- | :--- |
| Global fallback `<title>`, `<meta name="description">`, `<meta name="keywords">`, Open Graph, canonical | `frontend/index.html` |
| Client-side dynamic `<head>` manager (`title`, `description`, `og:*`, `canonical`, `robots`, `jsonLd`) | `frontend/src/components/custom/SeoHead.jsx` |
| Build-time pre-rendered HTML shells for non-JS crawlers (runs via `npm run build`) | `frontend/scripts/generate-seo-pages.mjs` |
| Crawler directives (`Allow`, `Disallow`, `Sitemap`) | `frontend/public/robots.txt` |
| Static fallback sitemap (local dev) | `frontend/public/sitemap.xml` |
| Live dynamic sitemap (static pages + MongoDB products) | `backend/src/routes/v1/seo.routes.js` (`/api/seo/sitemap.xml`) |
| Production serving of `/robots.txt` and proxying `/sitemap.xml` | `frontend/nginx.conf` |

---

## Core Rules

1. **`<meta name="keywords">` lives ONLY in `frontend/index.html`.** Do not duplicate a `keywords` prop across individual page components or `generate-seo-pages.mjs`.
2. **Unique `<title>` and `<meta name="description">` per route.** Never leave two indexable pages with identical title or description — SEMrush flags them as duplicates.
   - Aim for `<title>` around **50–60 characters**.
   - Aim for `<meta name="description">` around **120–160 characters**.
3. **Never stuff competitor brand names** or keywords for products that do not exist in the catalog.
4. **Keep alias and private pages out of the index:**
   - Alias URLs (e.g. `/privacy`, `/terms-of-service`): set `canonical` to the primary URL and `robots: 'noindex, follow'`.
   - Private/utility URLs (`/checkout`, `/profile`, `/settings`, `/404`): set `robots: 'noindex, nofollow'` (or `noIndex` prop on `<SeoHead>`).
5. **Never let `/robots.txt` or `/sitemap.xml` fall back to `index.html`.** Keep the explicit `location = /robots.txt` and `location = /sitemap.xml` blocks in `frontend/nginx.conf`.

---

## Workflows

### 1. Add SEO to a New Storefront Page

1. **Add `<SeoHead />` inside the page component** (`frontend/src/pages/<feature>/<feature>-page.jsx`):
   ```jsx
   import { SeoHead } from '../../components/custom/SeoHead.jsx';

   <SeoHead
     title="Unique Page Title | KashBites"
     description="Unique 120–160 character description tailored to this page."
     path="/your-route"
   />
   ```
   - For product/rich pages, also pass `image={product.images?.[0]}` and `jsonLd={productJsonLd}`.
   - For private/404 pages, pass `noIndex`.

2. **Add a matching entry to `ROUTE_META` in `frontend/scripts/generate-seo-pages.mjs`** (for static routes so non-JS crawlers see unique tags immediately):
   ```js
   {
     route: 'your-route',
     title: 'Unique Page Title | KashBites',
     description: 'Unique 120–160 character description tailored to this page.',
     canonical: `${SITE_URL}/your-route`,
   },
   ```
   *(Skip this step for dynamic routes like `/product/:slug`, which are handled by `<SeoHead />`.)*

3. **Add the route to the sitemap** (only if it should be indexed):
   - Add `{ path: '/your-route', changefreq: 'monthly', priority: '0.7' }` to `STATIC_ROUTES` in `backend/src/routes/v1/seo.routes.js`.
   - Mirror the `<url>` entry in `frontend/public/sitemap.xml` for local dev parity.

---

### 2. Update Global Keywords

Edit only the single `<meta name="keywords" content="..." />` tag in `frontend/index.html`. No other file needs to change.

---

### 3. Update an Existing Page's Title or Description

Keep both places in sync so JS and non-JS crawlers see the exact same metadata:
1. Update the `<SeoHead />` props in the page component.
2. Update the matching object in `ROUTE_META` inside `frontend/scripts/generate-seo-pages.mjs`.

---

### 4. Verify Changes

Run the frontend build (which runs both Vite and `generate-seo-pages.mjs`):
```bash
cd frontend && npm run build
```
Confirm:
- Build succeeds with `[SEO] Generated <N> route HTML shells in dist/`.
- `dist/robots.txt`, `dist/sitemap.xml`, and `dist/<route>/index.html` exist.
- If `backend/src/routes/v1/seo.routes.js` was modified, run:
  ```bash
  cd backend && node --check src/routes/v1/seo.routes.js
  ```
