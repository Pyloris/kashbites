import { pathToFileURL } from 'url';
import mongoose from 'mongoose';
import { connectDB } from '../connect.js';
import { SiteSettings } from '../models/site-settings.model.js';
import { DEFAULT_SITE_SETTINGS } from '../../services/settings.service.js';

export const TARGET_SHIPPING_FEE = 60;

/**
 * Idempotent migration to update SiteSettings.standardShippingFee to 60 INR.
 */
export async function runMigration() {
    await connectDB();

    const { standardShippingFee: _ignored, ...insertDefaults } = DEFAULT_SITE_SETTINGS;

    const existing = await SiteSettings.findOne({ key: 'global' }).lean();
    if (existing && existing.standardShippingFee === TARGET_SHIPPING_FEE) {
        console.log(`[Migration] SiteSettings.standardShippingFee is already ${TARGET_SHIPPING_FEE}. Skipping.`);
        return { updated: false, standardShippingFee: TARGET_SHIPPING_FEE };
    }

    const updatedDoc = await SiteSettings.findOneAndUpdate(
        { key: 'global' },
        {
            $set: { standardShippingFee: TARGET_SHIPPING_FEE },
            $setOnInsert: insertDefaults,
        },
        { upsert: true, new: true }
    ).lean();

    console.log(
        `[Migration] Updated SiteSettings.standardShippingFee: ${existing?.standardShippingFee ?? 'unset'} -> ${updatedDoc.standardShippingFee}`
    );
    return { updated: true, standardShippingFee: updatedDoc.standardShippingFee };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    runMigration()
        .then(async () => {
            await mongoose.disconnect().catch(() => {});
            process.exit(0);
        })
        .catch(async (err) => {
            console.error('[Migration] Failed:', err);
            await mongoose.disconnect().catch(() => {});
            process.exit(1);
        });
}
