import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '../dist');
const baseHtmlPath = path.join(distDir, 'index.html');

const SITE_URL = 'https://kashbites.com';

const ROUTE_META = [
  {
    route: 'catalog',
    title: 'Shop Dryfruits Online: Mix, Combo & Gift Box | KashBites',
    description:
      'Browse our complete dryfruits list: dryfruits mix, mixed dryfruits, dryfruits combo, dryfruits gift box, and Kashmir-origin dryfruits and nuts in airtight dryfruits packing.',
    canonical: `${SITE_URL}/catalog`,
  },
  {
    route: 'about',
    title: 'Best Kashmiri Dryfruits Brand & Sourcing Story | KashBites',
    description:
      'Discover why KashBites is trusted as a best dryfruits brand. Direct Himalayan orchard sourcing, hygienic dryfruits packing, and lab-tested dryfruits and nuts delivered across India.',
    canonical: `${SITE_URL}/about`,
  },
  {
    route: 'contact',
    title: 'Contact KashBites | Dryfruits Gift Box & Bulk Orders',
    description:
      'Contact KashBites for dryfruits online order support, corporate dryfruits gift box inquiries, custom dryfruits box packing, and wholesale dryfruits combo orders.',
    canonical: `${SITE_URL}/contact`,
  },
  {
    route: 'privacy-policy',
    title: 'Privacy Policy | KashBites',
    description:
      'Read how KashBites collects, uses, and protects your personal information, order details, and payment data.',
    canonical: `${SITE_URL}/privacy-policy`,
  },
  {
    route: 'privacy',
    title: 'Privacy Policy | KashBites',
    description:
      'Read how KashBites collects, uses, and protects your personal information, order details, and payment data.',
    canonical: `${SITE_URL}/privacy-policy`,
    robots: 'noindex, follow',
  },
  {
    route: 'terms',
    title: 'Terms of Service | KashBites',
    description:
      'Review KashBites terms of service, shipping policies, purity replacement guarantee, and order guidelines.',
    canonical: `${SITE_URL}/terms`,
  },
  {
    route: 'terms-of-service',
    title: 'Terms of Service | KashBites',
    description:
      'Review KashBites terms of service, shipping policies, purity replacement guarantee, and order guidelines.',
    canonical: `${SITE_URL}/terms`,
    robots: 'noindex, follow',
  },
  {
    route: 'checkout',
    title: 'Secure Checkout | KashBites',
    description:
      'Complete your KashBites order with fast Razorpay online payment or Cash on Delivery across India.',
    canonical: `${SITE_URL}/checkout`,
    robots: 'noindex, nofollow',
  },
  {
    route: 'profile',
    title: 'My Account & Orders | KashBites',
    description:
      'View your KashBites orders, manage saved delivery addresses, and track Chinar loyalty points.',
    canonical: `${SITE_URL}/profile`,
    robots: 'noindex, nofollow',
  },
  {
    route: 'settings',
    title: 'Account Settings | KashBites',
    description:
      'Manage your KashBites notification preferences, profile details, and saved delivery addresses.',
    canonical: `${SITE_URL}/settings`,
    robots: 'noindex, nofollow',
  },
];

const escapeAttr = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const baseHtml = fs.readFileSync(baseHtmlPath, 'utf8');

for (const page of ROUTE_META) {
  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttr(page.title)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapeAttr(page.description)}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeAttr(page.canonical)}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${escapeAttr(page.canonical)}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapeAttr(page.title)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${escapeAttr(page.description)}" />`
    );

  if (page.robots) {
    html = html.replace(
      '</head>',
      `    <meta name="robots" content="${escapeAttr(page.robots)}" />\n  </head>`
    );
  }

  const targetDir = path.join(distDir, page.route);
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');
}

console.log(`[SEO] Generated ${ROUTE_META.length} route HTML shells in dist/`);
