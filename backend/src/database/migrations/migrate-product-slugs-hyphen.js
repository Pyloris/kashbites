import { pathToFileURL } from 'url';
import mongoose from 'mongoose';
import { connectDB } from '../connect.js';
import { Product } from '../models/products.model.js';

const toHyphenSlug = (value) =>
    String(value || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

/**
 * Migration: ensures every Product has a lowercase hyphen-separated slug (`-` instead of `_` or spaces).
 */
export async function runMigration() {
    await connectDB();

    const products = await Product.find().sort({ createdAt: 1 });
    const usedSlugs = new Set();

    // Reserve already-valid hyphenated slugs first so we don't collide with them
    for (const p of products) {
        const s = String(p.slug || '');
        if (s && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)) {
            usedSlugs.add(s);
        }
    }

    let updated = 0;

    for (const product of products) {
        const currentSlug = String(product.slug || '');
        const isValidHyphenSlug = Boolean(currentSlug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(currentSlug));

        if (isValidHyphenSlug) {
            continue;
        }

        const baseSlug = toHyphenSlug(currentSlug || product.name) || `product-${product._id}`;
        let nextSlug = baseSlug;
        let suffix = 2;
        while (usedSlugs.has(nextSlug)) {
            nextSlug = `${baseSlug}-${suffix++}`;
        }
        usedSlugs.add(nextSlug);

        product.slug = nextSlug;
        await product.save();
        updated += 1;
        console.log(`[Migration] Updated product slug: "${currentSlug}" -> "${nextSlug}" (${product.name})`);
    }

    return { checked: products.length, updated };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    runMigration()
        .then(async (res) => {
            console.log('[Migration] Product slug migration complete:', res);
            await mongoose.disconnect().catch(() => {});
            process.exit(0);
        })
        .catch(async (err) => {
            console.error('[Migration] Product slug migration failed:', err);
            await mongoose.disconnect().catch(() => {});
            process.exit(1);
        });
}
