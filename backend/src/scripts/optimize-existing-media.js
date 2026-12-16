import mongoose from 'mongoose';
import path from 'node:path';
import { connectDb } from '../database/connect.js';
import { Product } from '../database/models/products.model.js';
import { Review } from '../database/models/reviews.model.js';
import {
    MINIO_BUCKET,
    initMinIO,
    getObjectBufferFromMinIO,
    uploadImageVariantsToMinIO,
    deleteFromMinIO,
} from '../config/minio.js';
import { generateImageVariants } from '../utils/image-optimizer.js';

const isDryRun = process.argv.includes('--dry-run');

/**
 * Extracts the MinIO objectKey from a stored media URL if it belongs to our bucket.
 */
const extractMinioObjectKey = (url) => {
    if (!url || typeof url !== 'string') return null;
    if (url.endsWith('/full.webp')) return null; // Already optimized

    const marker = `/${MINIO_BUCKET}/`;
    const idx = url.indexOf(marker);
    if (idx === -1) return null;

    const key = url.slice(idx + marker.length).split('?')[0];
    return key || null;
};

const formatBytes = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const run = async () => {
    await connectDb();
    const minioReady = await initMinIO();
    if (!minioReady) {
        console.error('[Backfill] MinIO is not reachable. Aborting.');
        process.exit(1);
    }

    const urlMigrationMap = new Map();
    const keysToDelete = new Set();
    let totalOriginalBytes = 0;
    let totalOptimizedFullBytes = 0;

    const processUrl = async (url) => {
        if (!url || typeof url !== 'string') return url;
        if (urlMigrationMap.has(url)) return urlMigrationMap.get(url);

        const objectKey = extractMinioObjectKey(url);
        if (!objectKey) return url;

        const folder = objectKey.includes('/') ? objectKey.split('/')[0] : 'products';
        const originalName = path.basename(objectKey);

        try {
            const rawBuffer = await getObjectBufferFromMinIO(objectKey);
            totalOriginalBytes += rawBuffer.length;

            const variants = await generateImageVariants(rawBuffer);
            if (!variants) {
                console.warn(`[Backfill] Skipping non-optimizable object: ${objectKey}`);
                return url;
            }

            totalOptimizedFullBytes += variants.full.length;

            if (isDryRun) {
                console.log(
                    `[DryRun] ${objectKey}: ${formatBytes(rawBuffer.length)} -> full=${formatBytes(variants.full.length)}, card=${formatBytes(variants.card.length)}, thumb=${formatBytes(variants.thumb.length)}`
                );
                urlMigrationMap.set(url, url);
                return url;
            }

            const uploaded = await uploadImageVariantsToMinIO(folder, originalName, variants);
            // Preserve the same URL style (relative /kashbites-media/... vs absolute) as the input URL
            const marker = `/${MINIO_BUCKET}/`;
            const idx = url.indexOf(marker);
            const prefix = url.slice(0, idx);
            const newUrl = `${prefix}${marker}${uploaded.objectKey}`;

            urlMigrationMap.set(url, newUrl);
            keysToDelete.add(objectKey);

            console.log(
                `[Backfill] Optimized ${objectKey} (${formatBytes(rawBuffer.length)}) -> ${uploaded.objectKey} (full=${formatBytes(variants.full.length)}, card=${formatBytes(variants.card.length)}, thumb=${formatBytes(variants.thumb.length)})`
            );
            return newUrl;
        } catch (err) {
            console.error(`[Backfill] Failed to process ${objectKey}:`, err.message);
            return url;
        }
    };

    const products = await Product.find({});
    console.log(`[Backfill] Scanning ${products.length} products...`);
    for (const product of products) {
        let modified = false;

        if (Array.isArray(product.images) && product.images.length > 0) {
            const nextImages = await Promise.all(product.images.map(processUrl));
            if (JSON.stringify(nextImages) !== JSON.stringify(product.images)) {
                product.images = nextImages;
                modified = true;
            }
        }

        if (Array.isArray(product.netWeights)) {
            for (const nw of product.netWeights) {
                if (Array.isArray(nw.images) && nw.images.length > 0) {
                    const nextNwImages = await Promise.all(nw.images.map(processUrl));
                    if (JSON.stringify(nextNwImages) !== JSON.stringify(nw.images)) {
                        nw.images = nextNwImages;
                        modified = true;
                    }
                }
            }
        }

        if (Array.isArray(product.purchaseVariants)) {
            for (const pv of product.purchaseVariants) {
                if (Array.isArray(pv.images) && pv.images.length > 0) {
                    const nextPvImages = await Promise.all(pv.images.map(processUrl));
                    if (JSON.stringify(nextPvImages) !== JSON.stringify(pv.images)) {
                        pv.images = nextPvImages;
                        modified = true;
                    }
                }
                if (Array.isArray(pv.linkedProducts)) {
                    for (const lp of pv.linkedProducts) {
                        if (lp.image) {
                            const nextImg = await processUrl(lp.image);
                            if (nextImg !== lp.image) {
                                lp.image = nextImg;
                                modified = true;
                            }
                        }
                    }
                }
            }
        }

        if (modified && !isDryRun) {
            await Product.updateOne(
                { _id: product._id },
                {
                    $set: {
                        images: product.images,
                        netWeights: product.netWeights,
                        purchaseVariants: product.purchaseVariants,
                    },
                }
            );
        }
    }

    const reviews = await Review.find({});
    console.log(`[Backfill] Scanning ${reviews.length} reviews...`);
    for (const review of reviews) {
        if (Array.isArray(review.images) && review.images.length > 0) {
            const nextImages = await Promise.all(review.images.map(processUrl));
            if (JSON.stringify(nextImages) !== JSON.stringify(review.images)) {
                review.images = nextImages;
                if (!isDryRun) {
                    await Review.updateOne(
                        { _id: review._id },
                        { $set: { images: nextImages } }
                    );
                }
            }
        }
    }

    if (!isDryRun && keysToDelete.size > 0) {
        console.log(`[Backfill] Deleting ${keysToDelete.size} original unoptimized objects from MinIO...`);
        for (const key of keysToDelete) {
            await deleteFromMinIO(key).catch((err) =>
                console.warn(`[Backfill] Could not delete ${key}:`, err.message)
            );
        }
    }

    console.log(
        `[Backfill] Complete${isDryRun ? ' (DRY RUN)' : ''}. Processed ${urlMigrationMap.size} unique images. ` +
        `Total original: ${formatBytes(totalOriginalBytes)} -> full.webp: ${formatBytes(totalOptimizedFullBytes)}`
    );

    await mongoose.disconnect();
};

run().catch((err) => {
    console.error('[Backfill] Fatal error:', err);
    process.exit(1);
});
