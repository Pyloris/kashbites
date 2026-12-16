import mongoose from 'mongoose';
import { SiteSettings } from '../database/models/site-settings.model.js';

export const DEFAULT_SITE_SETTINGS = {
    key: 'global',
    freeShippingThreshold: 999,
    standardShippingFee: 99,
    firstOrderPromoCode: 'FIRST10',
    firstOrderDiscountPercent: 10,
    currency: 'INR',
    currencySymbol: '₹',
    estimatedDeliveryDays: '2-3 business days',
};

let memorySettings = { ...DEFAULT_SITE_SETTINGS };

export class SettingsService {
    static async getSettings() {
        if (mongoose.connection.readyState === 1) {
            let doc = await SiteSettings.findOne({ key: 'global' }).lean().catch(() => null);
            if (!doc) {
                doc = await SiteSettings.create(DEFAULT_SITE_SETTINGS)
                    .then((created) => created.toObject())
                    .catch(() => null);
            }
            if (doc) {
                memorySettings = { ...DEFAULT_SITE_SETTINGS, ...doc };
                return memorySettings;
            }
        }
        return { ...memorySettings };
    }

    static async updateSettings(updates = {}) {
        const patch = {};
        if (updates.freeShippingThreshold !== undefined) {
            patch.freeShippingThreshold = Math.max(0, Number(updates.freeShippingThreshold));
        }
        if (updates.standardShippingFee !== undefined) {
            patch.standardShippingFee = Math.max(0, Number(updates.standardShippingFee));
        }
        if (updates.firstOrderPromoCode !== undefined) {
            patch.firstOrderPromoCode = String(updates.firstOrderPromoCode).trim().toUpperCase();
        }
        if (updates.firstOrderDiscountPercent !== undefined) {
            patch.firstOrderDiscountPercent = Math.min(100, Math.max(0, Number(updates.firstOrderDiscountPercent)));
        }
        if (updates.estimatedDeliveryDays !== undefined) {
            patch.estimatedDeliveryDays = String(updates.estimatedDeliveryDays).trim();
        }

        memorySettings = { ...memorySettings, ...patch };

        if (mongoose.connection.readyState === 1) {
            const doc = await SiteSettings.findOneAndUpdate(
                { key: 'global' },
                { $set: { key: 'global', ...patch } },
                { upsert: true, new: true }
            )
                .lean()
                .catch(() => null);
            if (doc) {
                memorySettings = { ...DEFAULT_SITE_SETTINGS, ...doc };
            }
        }

        return { ...memorySettings };
    }
}

export default SettingsService;
