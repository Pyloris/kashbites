import mongoose, { Schema } from 'mongoose';

const ProductSchema = new Schema({
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    category: { type: String, required: true },
    tagline: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    originalPrice: { type: Number, required: true },
    packetWeight: { type: String, default: '' },
    origin: { type: String, default: '' },
    batchCode: { type: String, default: '' },
    rating: { type: Number, default: 4.8 },
    reviewCount: { type: Number, default: 0 },
    images: [{ type: String }],
    netWeights: [
        {
            weight: { type: String, required: true },
            packs: { type: Number, default: 1, min: 1 },
            discountType: { type: String, enum: ['PERCENTAGE', 'AMOUNT'], default: 'PERCENTAGE' },
            discountValue: { type: Number, default: 0, min: 0 },
            price: { type: Number, required: true },
            originalPrice: { type: Number },
            tag: { type: String },
            subtitle: { type: String },
            images: [{ type: String }],
            inStock: { type: Boolean, default: true },
            stockQuantity: { type: Number, default: 50 },
        },
    ],
    nutrition: {
        calories: { type: String },
        protein: { type: String },
        healthyFats: { type: String },
        carbs: { type: String },
        fiber: { type: String },
    },
    certificate: {
        certificateNumber: { type: String },
        issuedBy: { type: String },
        labTestDate: { type: String },
        purityScore: { type: String },
        moistureLevel: { type: String },
        aflatoxinStatus: { type: String },
        originDistrict: { type: String },
        harvestSeason: { type: String },
    },
    packagingVideo: {
        title: { type: String },
        duration: { type: String },
        thumbnail: { type: String },
        facilityLocation: { type: String },
        cleanlinessStandard: { type: String },
        steps: [{ type: String }],
    },
    badges: [{ type: String }],
    ingredients: { type: String, default: '' },
    allergenInfo: { type: String, default: '' },
    highlights: [
        {
            title: { type: String },
            description: { type: String },
        },
    ],
    usageWays: [
        {
            title: { type: String },
            description: { type: String },
        },
    ],
    faqs: [
        {
            question: { type: String },
            answer: { type: String },
        },
    ],
    comparisonPoints: [
        {
            feature: { type: String },
            kashbites: { type: Boolean, default: true },
            marketBrand: { type: Boolean, default: false },
        },
    ],
    purchaseVariants: [
        {
            name: { type: String, required: true },
            description: { type: String, default: '' },
            images: [{ type: String }],
            linkedProducts: [
                {
                    productId: { type: String, required: true },
                    name: { type: String },
                    weight: { type: String },
                    image: { type: String },
                    regularPrice: { type: Number, required: true },
                },
            ],
            originalPrice: { type: Number, required: true },
            discountType: { type: String, enum: ['PERCENTAGE', 'FLAT'], default: 'PERCENTAGE' },
            discountValue: { type: Number, default: 0 },
            discountedPrice: { type: Number, required: true },
            internalCouponCode: { type: String, required: true },
            isActive: { type: Boolean, default: true },
        },
    ],
    featured: { type: Boolean, default: false },
    isCombo: { type: Boolean, default: false },
    inStock: { type: Boolean, default: true },
    stockQuantity: { type: Number, default: 120 },
    promotionalOfferTag: { type: String },
}, { timestamps: true });

export const Product = mongoose.models.Product || mongoose.model('Product', ProductSchema);

export default Product;
