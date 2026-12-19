import mongoose, { Schema } from 'mongoose';

const CouponSchema = new Schema({
    code: { type: String, required: true, unique: true, uppercase: true },
    description: { type: String, required: true },
    discountType: { type: String, enum: ['PERCENTAGE', 'FLAT'], default: 'PERCENTAGE' },
    discountValue: { type: Number, required: true },
    minOrderAmount: { type: Number, default: 0 },
    maxDiscountAmount: { type: Number },
    isActive: { type: Boolean, default: true },
    isInternal: { type: Boolean, default: false },
    purchaseVariantId: { type: String },
    expiryDate: { type: String, required: true },
    usageCount: { type: Number, default: 0 },
    maxUsagePerUser: { type: Number, default: 1 },
    maxTotalUsage: { type: Number },
    usedByUserIds: [{ type: String }],
    usedByEmails: [{ type: String, lowercase: true }],
    usedByPhones: [{ type: String }],
}, { timestamps: true });

export const Coupon = mongoose.models.Coupon || mongoose.model('Coupon', CouponSchema);

export default Coupon;
