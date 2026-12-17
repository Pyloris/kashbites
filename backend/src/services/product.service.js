import { Product } from '../database/models/products.model.js';
import { Category } from '../database/models/categories.model.js';
import { Coupon } from '../database/models/coupons.model.js';
import { productsStore } from '../data/store.js';
import { ApiError } from '../errors/api-error.js';
import mongoose from 'mongoose';

const stripInternalCouponCodes = (product) => {
    if (!product) return product;
    if (!Array.isArray(product.purchaseVariants) || product.purchaseVariants.length === 0) {
        return product;
    }
    return {
        ...product,
        purchaseVariants: product.purchaseVariants.map(({ internalCouponCode: _hidden, ...rest }) => rest),
    };
};

export class ProductService {
    /**
     * List products with filtering and sorting
     */
    static async list({ category, search, sort, isCombo, featured } = {}) {
        const query = {};
        if (category && category !== 'all') {
            query.category = category;
        }
        if (isCombo === 'true' || isCombo === true) {
            query.isCombo = true;
        }
        if (featured === 'true' || featured === true) {
            query.featured = true;
        }
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
                { tagline: { $regex: search, $options: 'i' } },
            ];
        }
        let sortOption = { createdAt: -1 };
        if (sort === 'price-low' || sort === 'price-asc') sortOption = { price: 1 };
        if (sort === 'price-high' || sort === 'price-desc') sortOption = { price: -1 };
        if (sort === 'rating') sortOption = { rating: -1 };

        const list = await Product.find(query).sort(sortOption).lean();
        return list.map(stripInternalCouponCodes);
    }

    /**
     * Retrieve single product by ID or slug
     */
    static async getById({ id }) {
        if (!id) {
            throw ApiError.badRequest('Product ID or slug is required');
        }

        const legacySlugMap = {
            'kb-prod-01': 'kashmiri-walnuts',
            'kb-prod-02': 'kashmiri-almonds',
            'kb-prod-03': 'dried-apricots',
            'kb-prod-04': 'walnut-kernels',
            'kb-prod-05': 'signature-collection-emerald-box',
            'kb-prod-06': 'mixed-dry-fruits',
            'kb-prod-07': 'valley-trio-harvest-combo',
            'kb-prod-08': 'kashmiri-raisins',
        };
        const targetId = legacySlugMap[id] || id;
        const slugVariants = Array.from(
            new Set([
                targetId,
                String(targetId).replace(/_/g, '-'),
                String(targetId).replace(/-/g, '_'),
            ])
        );

        const query = mongoose.Types.ObjectId.isValid(targetId)
            ? { $or: [{ _id: targetId }, { slug: { $in: slugVariants } }] }
            : { slug: { $in: slugVariants } };

        let product = null;
        if (mongoose.connection.readyState === 1) {
            product = await Product.findOne(query).lean();
        }

        if (!product) {
            const normalizeNameToSlug = (name) =>
                String(name || '')
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '_')
                    .replace(/^_|_$/g, '');
            const normalizedTarget = String(targetId).toLowerCase().replace(/-/g, '_');

            product = productsStore.find(
                (p) =>
                    slugVariants.includes(p.slug) ||
                    String(p._id) === String(targetId) ||
                    String(p.id) === String(targetId) ||
                    p.slug === id ||
                    String(p.id) === String(id) ||
                    normalizeNameToSlug(p.name) === normalizedTarget
            );
        }

        if (!product) {
            throw ApiError.notFound('Product not found');
        }

        return stripInternalCouponCodes(product);
    }

    /**
     * Retrieve featured combos
     */
    static async getFeaturedCombos() {
        const combos = await Product.find({ isCombo: true }).lean();
        return combos.map(stripInternalCouponCodes);
    }

    /**
     * Retrieve n random products distributed across distinct categories
     */
    static async getRandomProducts({ limit = 3 } = {}) {
        const count = Math.min(Math.max(parseInt(limit, 10) || 3, 1), 20);

        let allProducts = [];
        if (mongoose.connection.readyState === 1) {
            allProducts = await Product.find().lean().catch(() => []);
        }
        if (!Array.isArray(allProducts) || allProducts.length === 0) {
            allProducts = [...productsStore];
        }

        if (allProducts.length === 0) return [];

        const shuffle = (arr) => {
            const copy = [...arr];
            for (let i = copy.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [copy[i], copy[j]] = [copy[j], copy[i]];
            }
            return copy;
        };

        const byCategory = new Map();
        for (const p of allProducts) {
            const catKey = String(p.category || 'uncategorized').toLowerCase();
            if (!byCategory.has(catKey)) {
                byCategory.set(catKey, []);
            }
            byCategory.get(catKey).push(p);
        }

        const categoryBuckets = shuffle(Array.from(byCategory.values())).map(shuffle);
        const selected = [];

        while (selected.length < count) {
            let pickedInRound = false;
            for (const bucket of categoryBuckets) {
                if (bucket.length > 0 && selected.length < count) {
                    selected.push(bucket.pop());
                    pickedInRound = true;
                }
            }
            if (!pickedInRound) break;
        }

        return selected.map(stripInternalCouponCodes);
    }

    /**
     * Retrieve categories with dynamic product counts from MongoDB
     */
    static async getCategories() {
        const [categories, totalProductCount, categoryAggregations, combosCount] = await Promise.all([
            Category.find().lean(),
            Product.countDocuments(),
            Product.aggregate([
                { $group: { _id: '$category', count: { $sum: 1 } } },
            ]),
            Product.countDocuments({ $or: [{ isCombo: true }, { category: 'combos' }] }),
        ]);

        const countMap = {};
        for (const item of categoryAggregations) {
            countMap[item._id] = item.count;
        }
        countMap['combos'] = combosCount;

        return [
            {
                id: 'all',
                name: 'All Dry Fruits',
                count: totalProductCount,
                description: 'Complete Kashmir harvest collection',
            },
            ...categories.map((c) => ({
                id: c.id,
                name: c.name,
                description: c.description || '',
                count: countMap[c.id] || 0,
            })),
        ];
    }

    /**
     * Retrieve active promotional offers from MongoDB
     */
    static async getActiveOffers() {
        const coupons = await Coupon.find({ isActive: true, isInternal: { $ne: true } }).lean();
        return coupons.map((c) => ({
            id: c._id.toString(),
            title: c.code,
            subtitle: c.description,
            badgeText: `${c.discountValue}${c.discountType === 'PERCENTAGE' ? '%' : '₹'} OFF`,
            discountPercentage: c.discountType === 'PERCENTAGE' ? c.discountValue : undefined,
            targetCategory: 'all',
            couponCode: c.code,
            isActive: c.isActive,
        }));
    }

    /**
     * Estimate Air Express delivery window for a 6-digit Indian PIN code
     */
    static async estimateDelivery({ pincode }) {
        const cleanPin = String(pincode || '').trim();
        if (!/^[1-9][0-9]{5}$/.test(cleanPin)) {
            throw ApiError.badRequest('Please enter a valid 6-digit Indian PIN code');
        }

        const prefix2 = cleanPin.slice(0, 2);
        const metroPrefixes = new Set(['11', '12', '20', '40', '41', '50', '56', '60', '70']);
        let estimatedDays = '3–5 business days';
        if (prefix2 === '19' || prefix2 === '18') {
            estimatedDays = '1–2 business days';
        } else if (metroPrefixes.has(prefix2)) {
            estimatedDays = '2–3 business days';
        }

        return {
            serviceable: true,
            pincode: cleanPin,
            estimatedDays,
            courier: 'Standard Shipping from Srinagar',
            codAvailable: true,
            message: `Estimated delivery in ${estimatedDays} via Standard Shipping from Srinagar · COD available`,
        };
    }
}

export default ProductService;
