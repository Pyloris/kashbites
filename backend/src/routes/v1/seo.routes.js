import { Router } from 'express';
import mongoose from 'mongoose';
import sharp from 'sharp';
import { Product } from '../../database/models/products.model.js';
import { productsStore } from '../../data/store.js';
import {
    MINIO_BUCKET,
    getObjectBufferFromMinIO,
    getFallbackMediaObject,
} from '../../config/minio.js';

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

const stripHtml = (str = '') =>
    String(str)
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

const SITE_HOST_RE = /^http:\/\/((?:www\.)?kashbites\.com)(\/|$)/i;
const ALLOWED_KEY_PREFIX_RE = /^(products|reviews|reels)\//;

const toAbsoluteUrl = (url = '') => {
    const trimmed = String(url || '').trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) {
        return trimmed.replace(SITE_HOST_RE, 'https://$1$2');
    }
    return `${SITE_URL}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
};

const extractMinioObjectKey = (url = '') => {
    const marker = `/${MINIO_BUCKET}/`;
    const idx = url.indexOf(marker);
    if (idx === -1) return '';
    const key = decodeURIComponent(url.slice(idx + marker.length).split('?')[0].split('#')[0]);
    if (!key || key.includes('..') || !ALLOWED_KEY_PREFIX_RE.test(key)) return '';
    return key;
};

/**
 * Meta Catalog / Pixel reliably fetches HTTPS JPEG/PNG images and frequently rejects WebP or HTTP URLs.
 * Rewrites MinIO WebP image URLs to a cached HTTPS JPEG conversion endpoint.
 */
const toMetaImageUrl = (url = '') => {
    const absolute = toAbsoluteUrl(url);
    if (!absolute) return '';
    const isWebp = /\.webp(\?|#|$)/i.test(absolute);
    if (!isWebp) return absolute;
    const objectKey = extractMinioObjectKey(absolute);
    if (!objectKey) return absolute;
    return `${SITE_URL}/api/seo/meta-image.jpg?key=${encodeURIComponent(objectKey)}`;
};

const formatInrPrice = (amount) => `${Math.max(0, Number(amount || 0)).toFixed(2)} INR`;

const buildCatalogItemXml = ({
    id,
    itemGroupId,
    title,
    description,
    link,
    images = [],
    price,
    originalPrice,
    availability = 'in stock',
    category = 'Dry Fruits',
}) => {
    const cleanImages = [...new Set(images.map(toMetaImageUrl).filter(Boolean))];
    if (!id || !title || !link || cleanImages.length === 0) return '';

    const primaryImage = cleanImages[0];
    const additionalImages = cleanImages
        .slice(1, 10)
        .map((img) => `      <g:additional_image_link>${escapeXml(img)}</g:additional_image_link>`)
        .join('\n');

    const sellingPrice = Number(price || 0);
    const listPrice = Number(originalPrice || sellingPrice);
    const hasSale = listPrice > sellingPrice && sellingPrice > 0;
    const basePrice = hasSale ? listPrice : sellingPrice;

    const lines = [
        '    <item>',
        `      <g:id>${escapeXml(id)}</g:id>`,
        ...(itemGroupId ? [`      <g:item_group_id>${escapeXml(itemGroupId)}</g:item_group_id>`] : []),
        `      <g:title>${escapeXml(String(title).slice(0, 150))}</g:title>`,
        `      <g:description>${escapeXml(stripHtml(description || title).slice(0, 5000))}</g:description>`,
        `      <g:link>${escapeXml(link)}</g:link>`,
        `      <g:image_link>${escapeXml(primaryImage)}</g:image_link>`,
        ...(additionalImages ? [additionalImages] : []),
        `      <g:availability>${escapeXml(availability)}</g:availability>`,
        '      <g:condition>new</g:condition>',
        `      <g:price>${escapeXml(formatInrPrice(basePrice))}</g:price>`,
        ...(hasSale ? [`      <g:sale_price>${escapeXml(formatInrPrice(sellingPrice))}</g:sale_price>`] : []),
        '      <g:brand>KashBites</g:brand>',
        `      <g:product_type>${escapeXml(category)}</g:product_type>`,
        '      <g:identifier_exists>no</g:identifier_exists>',
        '    </item>',
    ];

    return lines.join('\n');
};

router.get('/meta-image.jpg', async (req, res) => {
    try {
        const rawKey = String(req.query.key || '').trim();
        if (!rawKey || rawKey.includes('..') || !ALLOWED_KEY_PREFIX_RE.test(rawKey)) {
            return res.status(400).type('text/plain').send('Invalid media key');
        }

        let sourceBuffer = null;
        try {
            sourceBuffer = await getObjectBufferFromMinIO(rawKey);
        } catch {
            const fallback = getFallbackMediaObject(rawKey);
            sourceBuffer = fallback?.buffer || null;
        }

        if (!sourceBuffer) {
            return res.status(404).type('text/plain').send('Image not found');
        }

        const jpegBuffer = await sharp(sourceBuffer)
            .jpeg({ quality: 88, mozjpeg: true })
            .toBuffer();

        res.setHeader('Content-Type', 'image/jpeg');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        return res.status(200).send(jpegBuffer);
    } catch (err) {
        console.error('[SEO] Failed to convert image for Meta catalog:', err);
        return res.status(500).type('text/plain').send('Failed to process image');
    }
});

router.get('/meta-catalog.xml', async (_req, res) => {
    try {
        let products = [];
        if (mongoose.connection.readyState === 1) {
            products = await Product.find({}).sort({ updatedAt: -1 }).lean();
        } else {
            products = productsStore;
        }

        const items = [];

        for (const product of products) {
            if (!product?._id || !product?.slug) continue;

            const productLink = `${SITE_URL}/product/${product.slug}`;
            const firstWeight = Array.isArray(product.netWeights) ? product.netWeights[0] : null;
            const sellingPrice = Number(firstWeight?.price ?? product.price ?? 0);
            const originalPrice = Number(firstWeight?.originalPrice ?? product.originalPrice ?? sellingPrice);
            const hasInStockWeight =
                Array.isArray(product.netWeights) && product.netWeights.length > 0
                    ? product.netWeights.some((w) => w?.inStock !== false)
                    : product.inStock !== false;

            const productImages = [
                ...(Array.isArray(firstWeight?.images) ? firstWeight.images : []),
                ...(product.primaryImage ? [product.primaryImage] : []),
                ...(Array.isArray(product.images) ? product.images : []),
            ];

            const baseItem = buildCatalogItemXml({
                id: String(product._id),
                title: product.name,
                description: product.description || product.tagline || product.name,
                link: productLink,
                images: productImages,
                price: sellingPrice,
                originalPrice,
                availability: hasInStockWeight ? 'in stock' : 'out of stock',
                category: product.category || 'Dry Fruits',
            });
            if (baseItem) items.push(baseItem);

            // Include combo/purchase variants because Meta Pixel AddToCart uses variant._id
            if (Array.isArray(product.purchaseVariants)) {
                for (const variant of product.purchaseVariants) {
                    const variantId = variant?._id ? String(variant._id) : null;
                    if (!variantId || !variant?.name) continue;
                    const variantImages = [
                        ...(Array.isArray(variant.images) ? variant.images : []),
                        ...(Array.isArray(variant.linkedProducts)
                            ? variant.linkedProducts.map((lp) => lp?.image).filter(Boolean)
                            : []),
                        ...productImages,
                    ];
                    const variantSelling = Number(variant.discountedPrice ?? variant.originalPrice ?? sellingPrice);
                    const variantOriginal = Number(variant.originalPrice ?? variantSelling);
                    const variantItem = buildCatalogItemXml({
                        id: variantId,
                        itemGroupId: String(product._id),
                        title: variant.name,
                        description: variant.description || product.description || variant.name,
                        link: productLink,
                        images: variantImages,
                        price: variantSelling,
                        originalPrice: variantOriginal,
                        availability: hasInStockWeight ? 'in stock' : 'out of stock',
                        category: product.category || 'Dry Fruits',
                    });
                    if (variantItem) items.push(variantItem);
                }
            }
        }

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>KashBites Product Catalog</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>Authentic Kashmir-origin dry fruits and gift combos from KashBites.</description>
${items.join('\n')}
  </channel>
</rss>
`;

        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=1800');
        return res.status(200).send(xml);
    } catch (err) {
        console.error('[SEO] Failed to generate meta-catalog.xml:', err);
        return res.status(500).type('text/plain').send('Failed to generate Meta catalog feed');
    }
});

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
