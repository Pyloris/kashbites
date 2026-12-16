import { pathToFileURL } from 'url';
import { connectDB } from '../connect.js';
import { Product } from '../models/products.model.js';
import { computeVariationPricing } from '../../services/admin.service.js';

/**
 * Infers pack count from legacy weight/subtitle strings when `packs` is not yet set.
 */
const inferPacksFromLegacyVariation = (nw) => {
    if (nw?.packs && Number(nw.packs) >= 1) {
        return Math.max(1, parseInt(nw.packs, 10));
    }
    const text = `${nw?.weight || ''} ${nw?.subtitle || ''}`;
    const packMatch =
        text.match(/pack\s*of\s*(\d+)/i) ||
        text.match(/(\d+)\s*[x×]\s*\d+/i) ||
        text.match(/(\d+)\s*(?:packs?|pouches?|jars?)/i);
    if (packMatch && Number(packMatch[1]) >= 1) {
        return Math.max(1, parseInt(packMatch[1], 10));
    }
    return 1;
};

/**
 * Pure transformation function to migrate a single legacy product document
 * to product-level base pricing + pack-based variations.
 */
export const migrateProductVariationsDocument = (productDoc) => {
    const legacyWeights = Array.isArray(productDoc?.netWeights) ? productDoc.netWeights : [];
    const firstWeight = legacyWeights[0] || {};

    const basePrice = Number(productDoc?.price || firstWeight.price || 0);
    const baseOriginalPrice = Number(
        productDoc?.originalPrice || firstWeight.originalPrice || Math.round(basePrice * 1.25)
    );

    const migratedWeights = legacyWeights.map((nw) => {
        const packs = inferPacksFromLegacyVariation(nw);
        const baseTotal = basePrice * packs;
        const legacyPrice = Number(nw.price ?? baseTotal);

        let discountType = nw.discountType || 'AMOUNT';
        let discountValue = nw.discountValue !== undefined ? Number(nw.discountValue) : 0;

        if (nw.discountValue === undefined) {
            if (baseTotal > 0 && legacyPrice < baseTotal) {
                discountType = 'AMOUNT';
                discountValue = Math.max(0, baseTotal - legacyPrice);
            } else {
                discountType = 'PERCENTAGE';
                discountValue = 0;
            }
        }

        const computed = computeVariationPricing({
            basePrice,
            baseOriginalPrice,
            variation: {
                ...nw,
                packs,
                discountType,
                discountValue,
            },
        });

        // Remove legacy description/subtitle on variations
        return {
            ...computed,
            subtitle: undefined,
        };
    });

    return {
        price: basePrice,
        originalPrice: baseOriginalPrice,
        netWeights: migratedWeights,
    };
};

export async function runMigration() {
    await connectDB();
    const products = await Product.find({});
    let migrated = 0;
    let skipped = 0;

    for (const doc of products) {
        const plain = doc.toObject();
        const alreadyMigrated =
            Array.isArray(plain.netWeights) &&
            plain.netWeights.length > 0 &&
            plain.netWeights.every((w) => w.packs >= 1 && w.discountType && w.subtitle === undefined);

        if (alreadyMigrated) {
            skipped += 1;
            continue;
        }

        const updates = migrateProductVariationsDocument(plain);
        doc.price = updates.price;
        doc.originalPrice = updates.originalPrice;
        doc.netWeights = updates.netWeights;
        await doc.save();
        migrated += 1;
    }

    console.log(`[Migration] Complete — Total: ${products.length}, Migrated: ${migrated}, Skipped: ${skipped}`);
    return { total: products.length, migrated, skipped };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    runMigration()
        .then(() => process.exit(0))
        .catch((err) => {
            console.error('[Migration] Failed:', err);
            process.exit(1);
        });
}
