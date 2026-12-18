import { Review } from '../database/models/reviews.model.js';
import { User } from '../database/models/users.model.js';
import { Product } from '../database/models/products.model.js';
import { reviewsStore, productsStore, usersStore } from '../data/store.js';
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

    static async create({ productId, userId, fallbackName, rating, title, comment, images, videos }) {
        if (!productId || !userId || !rating || !title || !comment) {
            throw ApiError.badRequest('Missing review fields');
        }

        let userDoc = null;
        if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(userId)) {
            userDoc = await User.findById(userId).select('name addresses').lean();
        }
        if (!userDoc) {
            userDoc = usersStore.find((u) => String(u._id) === String(userId));
        }

        const author = (userDoc?.name || fallbackName || 'Verified Customer').trim();
        const addresses = Array.isArray(userDoc?.addresses) ? userDoc.addresses : [];
        const primaryAddress = addresses.find((a) => a.isDefault) || addresses[0];
        const location = primaryAddress?.city
            ? primaryAddress.city.trim()
            : 'India';

        const reviewData = {
            productId,
            author,
            location,
            rating: Number(rating),
            title,
            comment,
            images: Array.isArray(images) ? images : [],
            videos: Array.isArray(videos) ? videos : [],
            verifiedBuyer: true,
            date: 'Just now',
        };

        if (mongoose.connection.readyState === 1) {
            const saved = await Review.create(reviewData);

            // Keep Product.reviewCount and Product.rating in sync
            const allReviews = await Review.find({ productId }).select('rating').lean();
            if (allReviews.length > 0) {
                const avg =
                    Math.round(
                        (allReviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / allReviews.length) * 10
                    ) / 10;
                const productQuery = mongoose.Types.ObjectId.isValid(productId)
                    ? { _id: productId }
                    : { slug: productId };
                await Product.updateOne(
                    productQuery,
                    { $set: { reviewCount: allReviews.length, rating: avg } }
                ).catch(() => {});
            }

            return saved.toObject();
        }

        const created = {
            _id: `rev-${Date.now()}`,
            ...reviewData,
        };
        reviewsStore.unshift(created);
        return created;
    }

    static async syncProductStats(productId) {
        if (mongoose.connection.readyState !== 1 || !productId) return;
        const allReviews = await Review.find({ productId }).select('rating').lean();
        const reviewCount = allReviews.length;
        const avg =
            reviewCount > 0
                ? Math.round(
                      (allReviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviewCount) * 10
                  ) / 10
                : 0;
        const productQuery = mongoose.Types.ObjectId.isValid(productId)
            ? { _id: productId }
            : { slug: productId };
        await Product.updateOne(productQuery, { $set: { reviewCount, rating: avg } }).catch(() => {});
    }

    static async adminGetAll({ productId, search } = {}) {
        if (mongoose.connection.readyState !== 1) {
            return reviewsStore;
        }

        const query = {};
        if (productId && productId !== 'all') {
            query.productId = productId;
        }
        if (search && search.trim()) {
            const regex = new RegExp(search.trim(), 'i');
            query.$or = [
                { author: regex },
                { title: regex },
                { comment: regex },
                { location: regex },
            ];
        }

        const [reviews, products] = await Promise.all([
            Review.find(query).sort({ createdAt: -1 }).lean(),
            Product.find({}).select('name slug').lean(),
        ]);

        const productMap = new Map();
        for (const p of products) {
            productMap.set(String(p._id), { name: p.name, slug: p.slug });
            if (p.slug) productMap.set(p.slug, { name: p.name, slug: p.slug });
        }

        return reviews.map((r) => {
            const prod = productMap.get(String(r.productId));
            return {
                ...r,
                productName: prod?.name || 'KashBites Product',
                productSlug: prod?.slug || '',
            };
        });
    }

    static async adminUpdate({ id, payload = {} }) {
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            throw ApiError.badRequest('Valid review ID is required');
        }

        const existing = await Review.findById(id).lean();
        if (!existing) {
            throw ApiError.notFound('Review not found');
        }

        const updateFields = {};
        if (payload.author !== undefined) updateFields.author = String(payload.author).trim();
        if (payload.location !== undefined) updateFields.location = String(payload.location).trim() || 'India';
        if (payload.rating !== undefined) {
            updateFields.rating = Math.min(5, Math.max(1, Number(payload.rating) || 5));
        }
        if (payload.title !== undefined) updateFields.title = String(payload.title).trim();
        if (payload.comment !== undefined) updateFields.comment = String(payload.comment).trim();
        if (Array.isArray(payload.images)) updateFields.images = payload.images;
        if (Array.isArray(payload.videos)) updateFields.videos = payload.videos;
        if (payload.verifiedBuyer !== undefined) updateFields.verifiedBuyer = Boolean(payload.verifiedBuyer);
        if (payload.date !== undefined) updateFields.date = String(payload.date).trim();

        // Update without modifying timestamps or adding any edited flag
        await Review.updateOne({ _id: id }, { $set: updateFields }, { timestamps: false });

        await ReviewService.syncProductStats(existing.productId);

        const updated = await Review.findById(id).lean();
        const prod = mongoose.Types.ObjectId.isValid(updated.productId)
            ? await Product.findById(updated.productId).select('name slug').lean()
            : await Product.findOne({ slug: updated.productId }).select('name slug').lean();

        return {
            ...updated,
            productName: prod?.name || 'KashBites Product',
            productSlug: prod?.slug || '',
        };
    }

    static async adminDelete({ id }) {
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            throw ApiError.badRequest('Valid review ID is required');
        }

        const existing = await Review.findById(id).lean();
        if (!existing) {
            throw ApiError.notFound('Review not found');
        }

        await Review.deleteOne({ _id: id });
        await ReviewService.syncProductStats(existing.productId);
        return { deleted: true, _id: id };
    }
}

export default ReviewService;
