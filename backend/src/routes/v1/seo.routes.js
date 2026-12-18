import { Router } from 'express';
import mongoose from 'mongoose';
import { Product } from '../../database/models/products.model.js';
import { productsStore } from '../../data/store.js';

const router = Router();

const SITE_URL = (process.env.STOREFRONT_URL || 'https://kashbites.com').replace(/\/+$/, '');

const STATIC_ROUTES = [
    { path: '/', changefreq: 'daily', priority: '1.0' },
    { path: '/catalog', changefreq: 'daily', priority: '0.9' },
    { path: '/about', changefreq: 'monthly', priority: '0.7' },
    { path: '/contact', changefreq: 'monthly', priority: '0.7' },
    { path: '/privacy-policy', changefreq: 'yearly', priority: '0.3' },
    { path: '/terms', changefreq: 'yearly', priority: '0.3' },
];

const escapeXml = (str = '') =>
    String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

router.get('/sitemap.xml', async (_req, res) => {
    try {
        let products = [];
        if (mongoose.connection.readyState === 1) {
            products = await Product.find({})
                .select('slug updatedAt')
                .sort({ updatedAt: -1 })
                .lean();
        } else {
            products = productsStore;
        }

        const today = new Date().toISOString().split('T')[0];

        const staticEntries = STATIC_ROUTES.map(
            (route) => `  <url>
    <loc>${escapeXml(`${SITE_URL}${route.path}`)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`
        );

        const productEntries = products
            .filter((p) => p?.slug)
            .map((p) => {
                const lastmod = p.updatedAt
                    ? new Date(p.updatedAt).toISOString().split('T')[0]
                    : today;
                return `  <url>
    <loc>${escapeXml(`${SITE_URL}/product/${p.slug}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
            });

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...staticEntries, ...productEntries].join('\n')}
</urlset>
`;

        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        return res.status(200).send(xml);
    } catch (err) {
        console.error('[SEO] Failed to generate sitemap.xml:', err);
        return res.status(500).type('text/plain').send('Failed to generate sitemap');
    }
});

export default router;
