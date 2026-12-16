import mongoose, { Schema } from 'mongoose';

const SiteSettingsSchema = new Schema(
    {
        key: { type: String, default: 'global', unique: true },
        freeShippingThreshold: { type: Number, default: 999 },
        standardShippingFee: { type: Number, default: 60 },
        firstOrderPromoCode: { type: String, default: 'FIRST10' },
        firstOrderDiscountPercent: { type: Number, default: 10 },
        currency: { type: String, default: 'INR' },
        currencySymbol: { type: String, default: '₹' },
        estimatedDeliveryDays: { type: String, default: '2-3 business days' },
    },
    { timestamps: true }
);

export const SiteSettings =
    mongoose.models.SiteSettings || mongoose.model('SiteSettings', SiteSettingsSchema);

export default SiteSettings;
