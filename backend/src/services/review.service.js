import { Review } from '../database/models/reviews.model.js';
import { reviewsStore, productsStore } from '../data/store.js';
import { ApiError } from '../errors/api-error.js';
import mongoose from 'mongoose';

export class ReviewService {
    static async getTop({ limit = 3 } = {}) {
        const safeLimit = Math.min(12, Math.max(1, parseInt(limit, 10) || 3));
        let reviews = [];

        if (mongoose.connection.readyState === 1) {
            reviews = await Review.find({})
                .sort({ rating: -1, createdAt: -1 })
                .limit(safeLimit)
                .lean();
        }

        if (!reviews || reviews.length === 0) {
            reviews = [...reviewsStore]
                .sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0))
                .slice(0, safeLimit);
        }

        const productMap = new Map();
        if (mongoose.connection.readyState === 1 && mongoose.models.Product) {
            const productIds = reviews
                .map((r) => r.productId)
                .filter((id) => mongoose.Types.ObjectId.isValid(id));
            if (productIds.length > 0) {
                const prods = await mongoose.models.Product.find({ _id: { $in: productIds } })
                    .select('name slug')
                    .lean();
                for (const p of prods) {
                    productMap.set(String(p._id), p.name);
                }
            }
        }
        for (const p of productsStore) {
            if (p._id) productMap.set(String(p._id), p.name);
            if (p.id) productMap.set(String(p.id), p.name);
            if (p.slug) productMap.set(String(p.slug), p.name);
        }

        return reviews.map((r) => ({
            ...r,
            productName: productMap.get(String(r.productId)) || 'KashBites Harvest',
        }));
    }

    static async getByProductId({ productId }) {
        if (!productId) {
            throw ApiError.badRequest('Product ID is required');
        }

        if (mongoose.connection.readyState === 1) {
            let targetId = productId;
            if (!mongoose.Types.ObjectId.isValid(productId)) {
                const Product = mongoose.models.Product;
                if (Product) {
                    const prod = await Product.findOne({ slug: productId }).lean();
                    if (prod) targetId = prod._id.toString();
                }
            }
            const reviews = await Review.find({ $or: [{ productId: targetId }, { productId }] }).sort({ createdAt: -1 }).lean();
            if (reviews.length > 0) {
                return reviews;
            }
        }

        return reviewsStore.filter((r) => r.productId === productId);
    }

    static async create({ productId, author, location, rating, title, comment, images }) {
        if (!productId || !author || !rating || !title || !comment) {
            throw ApiError.badRequest('Missing review fields');
        }

        const reviewData = {
            productId,
            author,
            location: location || 'Customer',
            rating: Number(rating),
            title,
            comment,
            images: Array.isArray(images) ? images : [],
            verifiedBuyer: true,
            date: 'Just now',
        };

        if (mongoose.connection.readyState === 1) {
            const saved = await Review.create(reviewData);
            return saved.toObject();
        }

        const created = {
            _id: `rev-${Date.now()}`,
            ...reviewData,
        };
        reviewsStore.unshift(created);
        return created;
    }
}

export default ReviewService;
