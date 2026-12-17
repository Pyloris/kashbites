import {
    adminsStore,
    productsStore,
    categoriesStore,
    couponsStore,
    offersStore,
    ordersStore,
    usersStore,
    shippingConfigStore,
    webhookLogsStore,
    dispatchOutboundOrderWebhook,
} from '../data/store.js';
import { ApiError } from '../errors/api-error.js';
import crypto from 'crypto';
import { PrelaunchLead } from '../database/models/prelaunch-leads.model.js';
import { Product } from '../database/models/products.model.js';
import { Category } from '../database/models/categories.model.js';
import { Coupon } from '../database/models/coupons.model.js';
import { Order } from '../database/models/orders.model.js';
import { User } from '../database/models/users.model.js';
import { ShippingConfig, WebhookLog } from '../database/models/shipping-configs.model.js';
import { RehbarPostService } from './rehbarpost.service.js';
import { signToken } from '../middleware/auth/index.js';
import mongoose from 'mongoose';

export const computeVariationPricing = ({ basePrice, baseOriginalPrice, variation, defaultStock = 50 }) => {
    const packs = Math.max(1, parseInt(variation?.packs ?? 1, 10) || 1);
    const discountType = variation?.discountType === 'AMOUNT' ? 'AMOUNT' : 'PERCENTAGE';
    const discountValue = Math.max(0, Number(variation?.discountValue ?? 0));

    const unitSelling = Number(basePrice ?? 0);
    const unitOriginal = Number(baseOriginalPrice || Math.round(unitSelling * 1.25));

    let computedPrice;
    let computedOriginalPrice;

    if (unitSelling > 0) {
        const baseTotal = unitSelling * packs;
        const discountAmt =
            discountType === 'AMOUNT'
                ? Math.min(discountValue, baseTotal)
                : Math.round((baseTotal * Math.min(100, discountValue)) / 100);
        computedPrice = Math.max(0, baseTotal - discountAmt);
        computedOriginalPrice = unitOriginal * packs;
    } else {
        computedPrice = Number(variation?.price || 0);
        computedOriginalPrice = Number(variation?.originalPrice || Math.round(computedPrice * 1.25));
    }

    return {
        weight: String(variation?.weight || variation?.name || `Pack of ${packs}`).trim(),
        packs,
        discountType,
        discountValue,
        price: computedPrice,
        originalPrice: computedOriginalPrice,
        tag: variation?.tag ? String(variation.tag).trim() : '',
        images: Array.isArray(variation?.images)
            ? variation.images.map((img) => String(img || '').trim()).filter(Boolean)
            : [],
        inStock: variation?.inStock !== false,
        stockQuantity: Number(variation?.stockQuantity ?? defaultStock),
    };
};

const formatProductForAdmin = (p) => {
    const id = p._id ? String(p._id) : (p.id ? String(p.id) : (p.slug || 'kb-prod-unknown'));
    return {
        ...p,
        _id: id,
        id: id,
        subtitle: p.subtitle || p.tagline || '',
        tagline: p.tagline || p.subtitle || '',
        primaryImage:
            p.primaryImage ||
            (Array.isArray(p.images) && p.images[0]) ||
            '',
        origin: p.origin || p.certificate?.originDistrict || '',
        batchCode: p.batchCode || p.certificate?.certificateNumber || '',
        reviewsCount: p.reviewsCount ?? p.reviewCount ?? 0,
        purchaseVariants: Array.isArray(p.purchaseVariants)
            ? p.purchaseVariants.map(({ internalCouponCode: _hidden, ...rest }) => rest)
            : [],
    };
};

/**
 * Generates unguessable internal coupon codes for purchase variants and syncs them with Coupon store/DB
 */
const syncPurchaseVariantsWithInternalCoupons = async (purchaseVariants, existingVariants = []) => {
    if (!Array.isArray(purchaseVariants)) return [];

    const existingMap = new Map();
    for (const ev of existingVariants) {
        if (ev?._id) existingMap.set(String(ev._id), ev);
        if (ev?.name) existingMap.set(String(ev.name).trim().toLowerCase(), ev);
    }

    const synced = [];
    for (const raw of purchaseVariants) {
        if (!raw || !String(raw.name || '').trim()) continue;
        const cleanName = String(raw.name).trim();
        const prev =
            (raw._id && existingMap.get(String(raw._id))) ||
            existingMap.get(cleanName.toLowerCase()) ||
            null;

        const variantId = raw._id && mongoose.Types.ObjectId.isValid(raw._id)
            ? String(raw._id)
            : prev?._id
            ? String(prev._id)
            : new mongoose.Types.ObjectId().toString();

        const linkedProducts = Array.isArray(raw.linkedProducts)
            ? raw.linkedProducts
                  .filter((lp) => lp && lp.productId)
                  .map((lp) => ({
                      productId: String(lp.productId),
                      name: String(lp.name || '').trim(),
                      weight: String(lp.weight || '500g').trim(),
                      image: String(lp.image || '').trim(),
                      regularPrice: Number(lp.regularPrice || 0),
                  }))
            : [];

        const computedOriginal = linkedProducts.reduce((sum, lp) => sum + Number(lp.regularPrice || 0), 0);
        const originalPrice = Number(raw.originalPrice || computedOriginal || 0);

        const discountType = raw.discountType === 'FLAT' ? 'FLAT' : 'PERCENTAGE';
        let discountValue = 0;
        let discountAmount = 0;

        if (raw.discountValue !== undefined && raw.discountValue !== '') {
            const rawVal = Math.max(0, Number(raw.discountValue) || 0);
            if (discountType === 'PERCENTAGE') {
                discountValue = Math.min(100, rawVal);
                discountAmount = Math.round((originalPrice * discountValue) / 100);
            } else {
                discountValue = Math.min(originalPrice, rawVal);
                discountAmount = discountValue;
            }
        } else {
            const fallbackDiscounted = Math.max(
                0,
                Math.min(Number(raw.discountedPrice ?? originalPrice), originalPrice || Number(raw.discountedPrice || 0))
            );
            discountAmount = Math.max(0, originalPrice - fallbackDiscounted);
            discountValue = discountAmount;
        }

        const discountedPrice = Math.max(0, originalPrice - discountAmount);

        const internalCouponCode =
            prev?.internalCouponCode ||
            `KBINT-${crypto.randomBytes(12).toString('hex').toUpperCase()}`;

        const isActive = raw.isActive !== false;
        const images = Array.isArray(raw.images)
            ? raw.images.map((img) => String(img || '').trim()).filter(Boolean)
            : [];

        const couponPayload = {
            code: internalCouponCode,
            description: `Internal combo discount for ${cleanName}`,
            discountType: raw.discountValue !== undefined && raw.discountValue !== '' ? discountType : 'FLAT',
            discountValue,
            minOrderAmount: 0,
            isActive,
            isInternal: true,
            purchaseVariantId: variantId,
            expiryDate: '2099-12-31',
        };

        const storeIdx = couponsStore.findIndex((c) => c.code === internalCouponCode);
        if (storeIdx !== -1) {
            Object.assign(couponsStore[storeIdx], couponPayload);
        } else {
            couponsStore.unshift({
                _id: `cpn-int-${variantId}`,
                ...couponPayload,
                usageCount: 0,
            });
        }

        if (mongoose.connection.readyState === 1) {
            await Coupon.findOneAndUpdate(
                { code: internalCouponCode },
                { $set: couponPayload },
                { upsert: true, new: true }
            ).catch((err) => {
                console.warn('[MongoDB] Internal coupon sync warning:', err.message);
            });
        }

        synced.push({
            _id: variantId,
            name: cleanName,
            description: String(raw.description || '').trim(),
            images,
            linkedProducts,
            originalPrice,
            discountType: couponPayload.discountType,
            discountValue,
            discountedPrice,
            internalCouponCode,
            isActive,
        });
    }

    return synced;
};

const formatOrderForAdmin = (o) => ({
    ...o,
    _id: o._id || o.orderNumber || o.orderId,
    orderId: o.orderNumber || o.orderId,
    orderNumber: o.orderNumber || o.orderId,
    totalAmount: Number(o.total ?? o.totalAmount ?? 0),
    total: Number(o.total ?? o.totalAmount ?? 0),
    customer: o.customer || {
        fullName: o.shippingAddress?.fullName || 'Customer',
        email: o.shippingAddress?.email || 'customer@kashbites.com',
        phone: o.shippingAddress?.phone || '+91 98765 43210',
        address: [o.shippingAddress?.addressLine1, o.shippingAddress?.addressLine2].filter(Boolean).join(', '),
        city: o.shippingAddress?.city || 'Srinagar',
        state: o.shippingAddress?.state || 'Jammu & Kashmir',
        pincode: o.shippingAddress?.pincode || '190001',
    },
});

const formatWebhookLogForAdmin = (l) => ({
    ...l,
    _id: l._id || l.id,
    orderId: l.orderNumber || l.orderId,
    success: l.statusCode >= 200 && l.statusCode < 300,
});

export class AdminService {
    // 1. Admin Authentication & Dashboard
    static async login({ username, password }) {
        if (typeof username !== 'string' || typeof password !== 'string') {
            throw ApiError.badRequest('Username and password are required');
        }

        const cleanUsername = username.trim().toLowerCase();
        if (!cleanUsername || !password || cleanUsername.length > 100 || password.length > 256) {
            throw ApiError.badRequest('Invalid username or password format');
        }

        const admin = adminsStore.find((a) => a.username.toLowerCase() === cleanUsername);
        const expectedDigest = crypto
            .createHash('sha256')
            .update(admin?.password || '__dummy_password__')
            .digest();
        const providedDigest = crypto
            .createHash('sha256')
            .update(password)
            .digest();
        const passwordMatches = Boolean(admin) && crypto.timingSafeEqual(expectedDigest, providedDigest);

        if (!passwordMatches) {
            throw ApiError.unauthorized('Invalid admin credentials');
        }

        admin.lastLogin = new Date().toISOString();
        const { password: _, ...adminData } = admin;

        const token = signToken(
            {
                id: admin._id || admin.username || 'admin',
                userId: admin._id || admin.username || 'admin',
                username: admin.username,
                email: admin.email,
                name: admin.name || admin.fullName || 'Shoaib Wani',
                role: admin.role || 'superadmin',
                isAdmin: true,
            },
            { expiresIn: '1d' }
        );

        return {
            token,
            admin: {
                ...adminData,
                fullName: admin.name || admin.fullName || 'Shoaib Wani',
            },
        };
    }

    static async getDashboardStats() {
        if (mongoose.connection.readyState === 1) {
            const [
                totalProducts,
                outOfStockProducts,
                orders,
                totalUsers,
                activeCoupons,
                totalPrelaunchLeads,
                shippingDoc,
                recentWebhooksCount,
            ] = await Promise.all([
                Product.countDocuments(),
                Product.countDocuments({ $or: [{ inStock: false }, { stockQuantity: 0 }] }),
                Order.find({}, 'orderStatus total').lean(),
                User.countDocuments(),
                Coupon.countDocuments({ isActive: true, isInternal: { $ne: true } }),
                PrelaunchLead.countDocuments().catch(() => 0),
                ShippingConfig.findOne().sort({ updatedAt: -1 }).lean(),
                WebhookLog.countDocuments(),
            ]);

            const totalOrders = orders.length;
            const activeOrders = orders.filter(
                (o) => o.orderStatus !== 'Delivered' && o.orderStatus !== 'Cancelled'
            ).length;
            const cancelledOrders = orders.filter((o) => o.orderStatus === 'Cancelled').length;
            const totalRevenue = orders
                .filter((o) => o.orderStatus !== 'Cancelled')
                .reduce((acc, o) => acc + (Number(o.total) || 0), 0);

            return {
                totalProducts,
                outOfStockProducts,
                totalOrders,
                activeOrders,
                cancelledOrders,
                totalRevenue,
                totalUsers,
                activeCoupons,
                totalPrelaunchLeads,
                webhookEnabled: shippingDoc ? Boolean(shippingDoc.isEnabled) : shippingConfigStore.isEnabled,
                recentWebhooksCount,
            };
        }

        const totalProducts = productsStore.length;
        const outOfStockProducts = productsStore.filter((p) => !p.inStock || p.stockQuantity === 0).length;
        const totalOrders = ordersStore.length;
        const activeOrders = ordersStore.filter((o) => o.orderStatus !== 'Delivered' && o.orderStatus !== 'Cancelled').length;
        const cancelledOrders = ordersStore.filter((o) => o.orderStatus === 'Cancelled').length;
        const totalRevenue = ordersStore
            .filter((o) => o.orderStatus !== 'Cancelled')
            .reduce((acc, o) => acc + (Number(o.total ?? o.totalAmount) || 0), 0);
        const totalUsers = usersStore.length;
        const activeCoupons = couponsStore.filter((c) => c.isActive && !c.isInternal).length;
        const totalPrelaunchLeads = await PrelaunchLead.countDocuments().catch(() => 0);

        return {
            totalProducts,
            outOfStockProducts,
            totalOrders,
            activeOrders,
            cancelledOrders,
            totalRevenue,
            totalUsers,
            activeCoupons,
            totalPrelaunchLeads,
            webhookEnabled: shippingConfigStore.isEnabled,
            recentWebhooksCount: webhookLogsStore.length,
        };
    }

    // 2. Inventory & Products
    static async getProducts() {
        if (mongoose.connection.readyState === 1) {
            const dbProducts = await Product.find().sort({ createdAt: -1 }).lean().catch(() => null);
            if (Array.isArray(dbProducts)) {
                return dbProducts.map(formatProductForAdmin);
            }
        }
        return productsStore.map(formatProductForAdmin);
    }

    static async createProduct(payload) {
        const {
            name,
            slug: rawSlug,
            category,
            tagline,
            subtitle,
            description,
            price,
            originalPrice,
            packetWeight,
            images,
            primaryImage,
            netWeights,
            badges,
            featured,
            isCombo,
            inStock,
            stockQuantity,
            promotionalOfferTag,
            originDistrict,
            origin,
            batchCode,
        } = payload;

        if (!name || !category) {
            throw ApiError.badRequest('Product name and category are required');
        }

        const baseSlug =
            String(rawSlug || name)
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-|-$/g, '') || `product-${Date.now()}`;

        let slug = baseSlug;
        let suffix = 2;
        if (mongoose.connection.readyState === 1) {
            while (await Product.exists({ slug })) {
                slug = `${baseSlug}-${suffix++}`;
            }
        } else {
            while (productsStore.some((p) => p.slug === slug)) {
                slug = `${baseSlug}-${suffix++}`;
            }
        }

        const resolvedBasePrice = Number(price || netWeights?.[0]?.price || 0);
        const resolvedBaseOriginalPrice = Number(
            originalPrice || (resolvedBasePrice ? Math.round(resolvedBasePrice * 1.25) : 0)
        );

        let parsedWeights = [];
        if (Array.isArray(netWeights) && netWeights.length > 0) {
            parsedWeights = netWeights
                .filter((w) => w && (w.weight || w.name || w.packs || w.price))
                .map((w) =>
                    computeVariationPricing({
                        basePrice: resolvedBasePrice,
                        baseOriginalPrice: resolvedBaseOriginalPrice,
                        variation: w,
                        defaultStock: stockQuantity ?? 50,
                    })
                );
        }

        const basePrice = resolvedBasePrice || parsedWeights[0]?.price || 0;
        const sanitizedImages = Array.isArray(images)
            ? images.map((img) => String(img || '').trim()).filter(Boolean)
            : primaryImage
            ? [String(primaryImage).trim()]
            : [];

        if (primaryImage && typeof primaryImage === 'string' && primaryImage.trim() && !sanitizedImages.includes(primaryImage.trim())) {
            sanitizedImages.unshift(primaryImage.trim());
        }

        const resolvedImages = sanitizedImages;
        const resolvedPrimaryImage = (primaryImage && typeof primaryImage === 'string' && primaryImage.trim()) || resolvedImages[0] || '';

        const syncedPurchaseVariants = await syncPurchaseVariantsWithInternalCoupons(payload.purchaseVariants);

        const generatedId = new mongoose.Types.ObjectId();
        const newProduct = {
            _id: generatedId.toString(),
            name,
            slug,
            category,
            tagline: (tagline || subtitle || name).trim(),
            subtitle: (subtitle || tagline || name).trim(),
            description: (description || tagline || subtitle || name).trim(),
            price: Number(price || basePrice || 0),
            originalPrice: Number(originalPrice || (price || basePrice ? Math.round(Number(price || basePrice) * 1.25) : 0)),
            packetWeight: String(packetWeight || '').trim(),
            rating: 5.0,
            reviewCount: 0,
            reviewsCount: 0,
            images: resolvedImages,
            primaryImage: resolvedPrimaryImage,
            origin: origin || originDistrict || '',
            batchCode: batchCode || '',
            netWeights: parsedWeights,
            nutrition: payload.nutrition || null,
            certificate: payload.certificate || null,
            packagingVideo: payload.packagingVideo || null,
            badges: Array.isArray(badges) ? badges : [],
            ingredients: String(payload.ingredients || '').trim(),
            allergenInfo: String(payload.allergenInfo || '').trim(),
            highlights: Array.isArray(payload.highlights)
                ? payload.highlights.filter((h) => h && h.title).map((h) => ({ title: String(h.title).trim(), description: String(h.description || '').trim() }))
                : [],
            usageWays: Array.isArray(payload.usageWays)
                ? payload.usageWays.filter((u) => u && u.title).map((u) => ({ title: String(u.title).trim(), description: String(u.description || '').trim() }))
                : [],
            faqs: Array.isArray(payload.faqs)
                ? payload.faqs.filter((f) => f && f.question).map((f) => ({ question: String(f.question).trim(), answer: String(f.answer || '').trim() }))
                : [],
            comparisonPoints: Array.isArray(payload.comparisonPoints)
                ? payload.comparisonPoints.filter((c) => c && c.feature).map((c) => ({ feature: String(c.feature).trim(), kashbites: c.kashbites !== false, marketBrand: Boolean(c.marketBrand) }))
                : [],
            purchaseVariants: syncedPurchaseVariants,
            featured: Boolean(featured),
            isCombo: Boolean(isCombo || category.toLowerCase().includes('combo')),
            inStock: inStock !== false,
            stockQuantity: Number(stockQuantity ?? 100),
            promotionalOfferTag: promotionalOfferTag || '',
        };

        productsStore.unshift(newProduct);

        if (mongoose.connection.readyState === 1) {
            await Product.create(newProduct).catch((err) => {
                console.warn('[MongoDB] Product create fallback to memory:', err.message);
            });
        }

        return formatProductForAdmin(newProduct);
    }

    static async updateProduct({ id, updates }) {
        if (!id) {
            throw ApiError.badRequest('Product ID or slug is required');
        }

        const stringId = String(id).trim();
        const isValidObjectId = mongoose.Types.ObjectId.isValid(stringId);
        const query = isValidObjectId
            ? { $or: [{ _id: stringId }, { slug: stringId }] }
            : { slug: stringId };

        let idx = productsStore.findIndex(
            (p) =>
                String(p._id) === stringId ||
                String(p.id) === stringId ||
                String(p.slug) === stringId
        );

        let existing = idx !== -1 ? productsStore[idx] : null;
        if (!existing && mongoose.connection.readyState === 1) {
            existing = await Product.findOne(query).lean().catch(() => null);
        }

        if (!existing) {
            throw ApiError.notFound('Product not found');
        }

        const parsedUpdates = { ...updates };

        if (updates.slug !== undefined) {
            const normalizedSlug = String(updates.slug || updates.name || existing.name || '')
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-|-$/g, '');
            if (!normalizedSlug) {
                throw ApiError.badRequest('Product slug cannot be empty');
            }
            if (mongoose.connection.readyState === 1) {
                const duplicate = await Product.findOne({
                    slug: normalizedSlug,
                    _id: { $ne: existing._id },
                }).lean();
                if (duplicate) {
                    throw ApiError.conflict(`Slug "${normalizedSlug}" is already in use by another product`);
                }
            } else {
                const duplicate = productsStore.find(
                    (p) => p.slug === normalizedSlug && String(p._id) !== String(existing._id)
                );
                if (duplicate) {
                    throw ApiError.conflict(`Slug "${normalizedSlug}" is already in use by another product`);
                }
            }
            parsedUpdates.slug = normalizedSlug;
        }

        if (updates.images !== undefined) {
            const sanitizedImages = Array.isArray(updates.images)
                ? updates.images.map((img) => String(img || '').trim()).filter(Boolean)
                : updates.primaryImage
                ? [String(updates.primaryImage).trim()]
                : [];
            if (sanitizedImages.length > 0) {
                parsedUpdates.images = sanitizedImages;
                parsedUpdates.primaryImage = updates.primaryImage || sanitizedImages[0];
            }
        }

        const effectiveBasePrice = updates.price !== undefined ? Number(updates.price) : Number(existing.price || 0);
        const effectiveBaseOriginalPrice =
            updates.originalPrice !== undefined
                ? Number(updates.originalPrice)
                : Number(existing.originalPrice || Math.round(effectiveBasePrice * 1.25));

        if (updates.price !== undefined) parsedUpdates.price = effectiveBasePrice;
        if (updates.originalPrice !== undefined) parsedUpdates.originalPrice = effectiveBaseOriginalPrice;
        if (updates.packetWeight !== undefined) parsedUpdates.packetWeight = String(updates.packetWeight || '').trim();

        if (Array.isArray(updates.netWeights)) {
            parsedUpdates.netWeights = updates.netWeights
                .filter((w) => w && (w.weight || w.name || w.packs || w.price))
                .map((w) =>
                    computeVariationPricing({
                        basePrice: effectiveBasePrice,
                        baseOriginalPrice: effectiveBaseOriginalPrice,
                        variation: w,
                    })
                );
        } else if ((updates.price !== undefined || updates.originalPrice !== undefined) && Array.isArray(existing.netWeights)) {
            parsedUpdates.netWeights = existing.netWeights.map((w) =>
                computeVariationPricing({
                    basePrice: effectiveBasePrice,
                    baseOriginalPrice: effectiveBaseOriginalPrice,
                    variation: w,
                })
            );
        }

        if (Array.isArray(updates.purchaseVariants)) {
            parsedUpdates.purchaseVariants = await syncPurchaseVariantsWithInternalCoupons(
                updates.purchaseVariants,
                existing.purchaseVariants || []
            );
        }

        if (updates.ingredients !== undefined) parsedUpdates.ingredients = String(updates.ingredients || '').trim();
        if (updates.allergenInfo !== undefined) parsedUpdates.allergenInfo = String(updates.allergenInfo || '').trim();
        if (Array.isArray(updates.highlights)) {
            parsedUpdates.highlights = updates.highlights
                .filter((h) => h && h.title)
                .map((h) => ({ title: String(h.title).trim(), description: String(h.description || '').trim() }));
        }
        if (Array.isArray(updates.usageWays)) {
            parsedUpdates.usageWays = updates.usageWays
                .filter((u) => u && u.title)
                .map((u) => ({ title: String(u.title).trim(), description: String(u.description || '').trim() }));
        }
        if (Array.isArray(updates.faqs)) {
            parsedUpdates.faqs = updates.faqs
                .filter((f) => f && f.question)
                .map((f) => ({ question: String(f.question).trim(), answer: String(f.answer || '').trim() }));
        }
        if (Array.isArray(updates.comparisonPoints)) {
            parsedUpdates.comparisonPoints = updates.comparisonPoints
                .filter((c) => c && c.feature)
                .map((c) => ({ feature: String(c.feature).trim(), kashbites: c.kashbites !== false, marketBrand: Boolean(c.marketBrand) }));
        }

        const updated = {
            ...existing,
            ...parsedUpdates,
            tagline: parsedUpdates.tagline || parsedUpdates.subtitle || existing.tagline,
            subtitle: parsedUpdates.subtitle || parsedUpdates.tagline || existing.subtitle,
            price: parsedUpdates.price !== undefined ? Number(parsedUpdates.price) : existing.price,
            originalPrice:
                parsedUpdates.originalPrice !== undefined
                    ? Number(parsedUpdates.originalPrice)
                    : existing.originalPrice,
            stockQuantity:
                parsedUpdates.stockQuantity !== undefined
                    ? Number(parsedUpdates.stockQuantity)
                    : existing.stockQuantity,
        };

        if (idx !== -1) {
            productsStore[idx] = updated;
        } else {
            productsStore.unshift(updated);
        }

        if (mongoose.connection.readyState === 1) {
            await Product.findOneAndUpdate(
                query,
                { $set: updated },
                { new: true }
            ).catch(() => null);
        }

        return formatProductForAdmin(updated);
    }

    static async toggleProductStock({ id, inStock, variantWeight, stockQuantity }) {
        if (!id) {
            throw ApiError.badRequest('Product ID or slug is required');
        }

        const stringId = String(id).trim();
        const isValidObjectId = mongoose.Types.ObjectId.isValid(stringId);
        const query = isValidObjectId
            ? { $or: [{ _id: stringId }, { slug: stringId }] }
            : { slug: stringId };

        let idx = productsStore.findIndex(
            (p) =>
                String(p._id) === stringId ||
                String(p.id) === stringId ||
                String(p.slug) === stringId
        );

        let product = idx !== -1 ? productsStore[idx] : null;
        if (!product && mongoose.connection.readyState === 1) {
            product = await Product.findOne(query).lean().catch(() => null);
            if (product) {
                productsStore.push(product);
                idx = productsStore.length - 1;
            }
        }

        if (!product) {
            throw ApiError.notFound('Product not found');
        }

        if (variantWeight) {
            const variant = product.netWeights?.find((w) => w.weight === variantWeight);
            if (variant) {
                variant.inStock = inStock !== undefined ? Boolean(inStock) : !variant.inStock;
                if (stockQuantity !== undefined) variant.stockQuantity = Number(stockQuantity);
            }
            product.inStock = product.netWeights?.some((w) => w.inStock) ?? true;
        } else {
            product.inStock = inStock !== undefined ? Boolean(inStock) : !product.inStock;
            if (stockQuantity !== undefined) {
                product.stockQuantity = Number(stockQuantity);
            } else if (!product.inStock) {
                product.stockQuantity = 0;
            } else if (product.stockQuantity === 0) {
                product.stockQuantity = 100;
            }
            if (Array.isArray(product.netWeights)) {
                product.netWeights.forEach((w) => {
                    w.inStock = product.inStock;
                });
            }
        }

        if (mongoose.connection.readyState === 1) {
            await Product.findOneAndUpdate(
                query,
                { $set: { inStock: product.inStock, stockQuantity: product.stockQuantity, netWeights: product.netWeights } },
                { new: true }
            ).catch(() => null);
        }

        return formatProductForAdmin(product);
    }

    static async bulkAdjustPrices({ category = 'all', adjustmentType = 'PERCENTAGE', value = 0, operation, direction }) {
        const resolvedOp = operation || direction || 'INCREASE';
        const numVal = Number(value);
        if (!numVal || numVal <= 0) {
            throw ApiError.badRequest('Provide a valid positive adjustment value');
        }

        let affectedCount = 0;
        const normCat = String(category).toLowerCase();

        productsStore.forEach((product) => {
            const prodCat = String(product.category).toLowerCase();
            if (normCat === 'all' || prodCat === normCat || normCat.includes(prodCat) || prodCat.includes(normCat)) {
                affectedCount += 1;
                const multiplier = resolvedOp === 'DECREASE' ? -1 : 1;
                const adjustAmount = (currentPrice) => {
                    if (adjustmentType === 'PERCENTAGE') {
                        return Math.max(10, Math.round(currentPrice * (1 + (multiplier * numVal) / 100)));
                    }
                    return Math.max(10, Math.round(currentPrice + multiplier * numVal));
                };

                product.price = adjustAmount(product.price);
                product.originalPrice = Math.max(product.price, adjustAmount(product.originalPrice));

                if (Array.isArray(product.netWeights)) {
                    product.netWeights.forEach((w) => {
                        w.price = adjustAmount(w.price);
                        if (w.originalPrice) {
                            w.originalPrice = Math.max(w.price, adjustAmount(w.originalPrice));
                        }
                    });
                }
            }
        });

        return {
            affectedCount,
            products: productsStore.map(formatProductForAdmin),
            resolvedOp,
            numVal,
            adjustmentType,
        };
    }

    static async deleteProduct({ id }) {
        if (!id) {
            throw ApiError.badRequest('Product ID or slug is required');
        }

        const stringId = String(id).trim();
        const isValidObjectId = mongoose.Types.ObjectId.isValid(stringId);
        const query = isValidObjectId
            ? { $or: [{ _id: stringId }, { slug: stringId }] }
            : { slug: stringId };

        let dbDeleted = null;
        if (mongoose.connection.readyState === 1) {
            dbDeleted = await Product.findOneAndDelete(query).catch((err) => {
                console.warn('[AdminService] DB delete error:', err.message);
                return null;
            });
        }

        const idx = productsStore.findIndex(
            (p) =>
                String(p._id) === stringId ||
                String(p.id) === stringId ||
                String(p.slug) === stringId
        );

        if (idx !== -1) {
            productsStore.splice(idx, 1);
        } else if (!dbDeleted) {
            throw ApiError.notFound('Product not found');
        }

        return { deleted: true, id: stringId };
    }

    // 3. Categories Management
    static async getCategories() {
        if (mongoose.connection.readyState === 1) {
            const [dbCategories, dbProducts] = await Promise.all([
                Category.find().lean().catch(() => null),
                Product.find({}, 'category').lean().catch(() => []),
            ]);
            if (Array.isArray(dbCategories)) {
                return dbCategories.map((c) => {
                    const catId = c.id || c.slug || c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                    const count = (dbProducts || []).filter(
                        (p) =>
                            p.category &&
                            (p.category.toLowerCase() === catId.toLowerCase() ||
                             p.category.toLowerCase() === c.name.toLowerCase())
                    ).length;
                    return {
                        ...c,
                        _id: c._id ? String(c._id) : catId,
                        id: catId,
                        slug: catId,
                        productCount: count,
                    };
                });
            }
        }

        return categoriesStore.map((c) => ({
            ...c,
            _id: c.id,
            slug: c.id,
            featured: true,
            productCount: productsStore.filter(
                (p) =>
                    p.category.toLowerCase() === c.id.toLowerCase() ||
                    p.category.toLowerCase() === c.name.toLowerCase()
            ).length,
        }));
    }

    static async createCategory({ id, name, description }) {
        if (!name || !String(name).trim()) {
            throw ApiError.badRequest('Category name is required');
        }
        const trimmedName = String(name).trim();
        const slugId = (id || trimmedName)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');

        if (!slugId || slugId === 'all') {
            throw ApiError.badRequest('A valid category identifier is required');
        }

        const cleanDescription =
            description !== undefined && String(description).trim() !== ''
                ? String(description).trim()
                : `Authentic Kashmiri ${trimmedName}`;

        if (mongoose.connection.readyState === 1) {
            const existing = await Category.findOne({ id: slugId }).lean();
            if (existing) {
                throw ApiError.conflict('Category ID already exists');
            }

            const created = await Category.create({
                id: slugId,
                name: trimmedName,
                description: cleanDescription,
            });

            if (!categoriesStore.some((c) => c.id === slugId)) {
                categoriesStore.push({
                    id: slugId,
                    name: trimmedName,
                    description: cleanDescription,
                });
            }

            return {
                _id: String(created._id),
                id: created.id,
                slug: created.id,
                name: created.name,
                description: created.description,
                productCount: 0,
            };
        }

        if (categoriesStore.some((c) => c.id === slugId)) {
            throw ApiError.conflict('Category ID already exists');
        }

        const newCat = {
            id: slugId,
            name: trimmedName,
            description: cleanDescription,
        };
        categoriesStore.push(newCat);
        return { ...newCat, _id: newCat.id, slug: newCat.id, productCount: 0 };
    }

    static async updateCategory({ id, name, description }) {
        if (!name || !String(name).trim()) {
            throw ApiError.badRequest('Category name is required');
        }
        const stringId = String(id).trim();
        const trimmedName = String(name).trim();
        const cleanDescription =
            description !== undefined ? String(description).trim() : undefined;

        if (mongoose.connection.readyState === 1) {
            const query = mongoose.Types.ObjectId.isValid(stringId)
                ? { $or: [{ id: stringId.toLowerCase() }, { _id: stringId }] }
                : { id: stringId.toLowerCase() };

            const updates = { name: trimmedName };
            if (cleanDescription !== undefined) {
                updates.description = cleanDescription;
            }

            const updated = await Category.findOneAndUpdate(
                query,
                { $set: updates },
                { new: true }
            ).lean();

            if (!updated) {
                throw ApiError.notFound('Category not found');
            }

            const catId = updated.id;
            const storeIdx = categoriesStore.findIndex((c) => c.id === catId);
            if (storeIdx !== -1) {
                categoriesStore[storeIdx] = {
                    ...categoriesStore[storeIdx],
                    name: updated.name,
                    description: updated.description,
                };
            }

            const escapedId = catId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const escapedName = updated.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const productCount = await Product.countDocuments({
                category: { $regex: new RegExp(`^(${escapedId}|${escapedName})$`, 'i') },
            }).catch(() => 0);

            return {
                ...updated,
                _id: String(updated._id),
                id: catId,
                slug: catId,
                productCount,
            };
        }

        const idx = categoriesStore.findIndex(
            (c) => c.id.toLowerCase() === stringId.toLowerCase()
        );
        if (idx === -1) {
            throw ApiError.notFound('Category not found');
        }

        categoriesStore[idx] = {
            ...categoriesStore[idx],
            name: trimmedName,
            ...(cleanDescription !== undefined ? { description: cleanDescription } : {}),
        };

        const cat = categoriesStore[idx];
        const productCount = productsStore.filter(
            (p) =>
                p.category &&
                (p.category.toLowerCase() === cat.id.toLowerCase() ||
                 p.category.toLowerCase() === cat.name.toLowerCase())
        ).length;

        return { ...cat, _id: cat.id, slug: cat.id, productCount };
    }

    static async deleteCategory({ id }) {
        const stringId = String(id).trim();

        if (mongoose.connection.readyState === 1) {
            const query = mongoose.Types.ObjectId.isValid(stringId)
                ? { $or: [{ id: stringId.toLowerCase() }, { _id: stringId }] }
                : { id: stringId.toLowerCase() };

            const existing = await Category.findOne(query).lean();
            if (!existing) {
                throw ApiError.notFound('Category not found');
            }

            const catId = existing.id;
            const escapedId = catId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const escapedName = existing.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const assignedCount = await Product.countDocuments({
                category: { $regex: new RegExp(`^(${escapedId}|${escapedName})$`, 'i') },
            });

            if (assignedCount > 0) {
                throw ApiError.badRequest(
                    `Cannot delete category "${existing.name}" because ${assignedCount} product(s) are assigned to it.`
                );
            }

            await Category.deleteOne({ _id: existing._id });

            const storeIdx = categoriesStore.findIndex((c) => c.id === catId);
            if (storeIdx !== -1) {
                categoriesStore.splice(storeIdx, 1);
            }

            return { deleted: true, id: catId };
        }

        const idx = categoriesStore.findIndex(
            (c) => c.id.toLowerCase() === stringId.toLowerCase()
        );
        if (idx === -1) {
            throw ApiError.notFound('Category not found');
        }

        const cat = categoriesStore[idx];
        const assignedCount = productsStore.filter(
            (p) =>
                p.category &&
                (p.category.toLowerCase() === cat.id.toLowerCase() ||
                 p.category.toLowerCase() === cat.name.toLowerCase())
        ).length;

        if (assignedCount > 0) {
            throw ApiError.badRequest(
                `Cannot delete category "${cat.name}" because ${assignedCount} product(s) are assigned to it.`
            );
        }

        categoriesStore.splice(idx, 1);
        return { deleted: true, id: cat.id };
    }

    // 4. Coupons & Promotional Offers
    static async getCoupons() {
        if (mongoose.connection.readyState === 1) {
            return await Coupon.find({ isInternal: { $ne: true } }).sort({ createdAt: -1 }).lean();
        }
        return couponsStore.filter((c) => !c.isInternal);
    }

    static async createCoupon(payload) {
        const {
            code,
            description,
            discountType = 'PERCENTAGE',
            discountValue,
            minOrderAmount = 0,
            maxDiscountAmount,
            expiryDate = '2027-12-31',
        } = payload;

        if (!code || !discountValue) {
            throw ApiError.badRequest('Coupon code and discount value are required');
        }

        const cleanCode = String(code).trim().toUpperCase();
        if (mongoose.connection.readyState === 1) {
            const existing = await Coupon.findOne({ code: cleanCode }).lean();
            if (existing) {
                throw ApiError.conflict('Coupon code already exists');
            }
            const created = await Coupon.create({
                code: cleanCode,
                description:
                    description ||
                    `${discountType === 'PERCENTAGE' ? discountValue + '%' : '₹' + discountValue} discount coupon`,
                discountType: discountType === 'FLAT' ? 'FLAT' : 'PERCENTAGE',
                discountValue: Number(discountValue),
                minOrderAmount: Number(minOrderAmount || 0),
                maxDiscountAmount: maxDiscountAmount ? Number(maxDiscountAmount) : undefined,
                isActive: true,
                expiryDate,
                usageCount: 0,
            });
            return created.toObject();
        }

        if (couponsStore.some((c) => c.code === cleanCode)) {
            throw ApiError.conflict('Coupon code already exists');
        }

        const newCoupon = {
            _id: `cpn-${Date.now()}`,
            code: cleanCode,
            description:
                description ||
                `${discountType === 'PERCENTAGE' ? discountValue + '%' : '₹' + discountValue} discount coupon`,
            discountType: discountType === 'FLAT' ? 'FLAT' : 'PERCENTAGE',
            discountValue: Number(discountValue),
            minOrderAmount: Number(minOrderAmount || 0),
            maxDiscountAmount: maxDiscountAmount ? Number(maxDiscountAmount) : undefined,
            isActive: true,
            expiryDate,
            usageCount: 0,
        };

        couponsStore.unshift(newCoupon);
        return newCoupon;
    }

    static async updateCoupon({ id, updates }) {
        if (mongoose.connection.readyState === 1) {
            const query = mongoose.Types.ObjectId.isValid(id)
                ? { $or: [{ _id: id }, { code: String(id).toUpperCase() }] }
                : { code: String(id).toUpperCase() };
            const updated = await Coupon.findOneAndUpdate(query, { $set: updates }, { new: true }).lean();
            if (!updated) {
                throw ApiError.notFound('Coupon not found');
            }
            return updated;
        }

        const coupon = couponsStore.find((c) => c._id === id || c.code === id);
        if (!coupon) {
            throw ApiError.notFound('Coupon not found');
        }
        Object.assign(coupon, updates);
        return coupon;
    }

    static async deleteCoupon({ id }) {
        if (mongoose.connection.readyState === 1) {
            const query = mongoose.Types.ObjectId.isValid(id)
                ? { $or: [{ _id: id }, { code: String(id).toUpperCase() }] }
                : { code: String(id).toUpperCase() };
            const deleted = await Coupon.findOneAndDelete(query).lean();
            if (!deleted) {
                throw ApiError.notFound('Coupon not found');
            }
            return { deleted: true, id };
        }

        const idx = couponsStore.findIndex((c) => c._id === id || c.code === id);
        if (idx === -1) {
            throw ApiError.notFound('Coupon not found');
        }
        couponsStore.splice(idx, 1);
        return { deleted: true, id };
    }

    static async getOffers() {
        return offersStore.map((o) => ({
            ...o,
            _id: o.id,
            applicableCategory: o.targetCategory || 'All',
        }));
    }

    static async createOffer(payload) {
        const {
            title,
            subtitle,
            badgeText,
            discountPercentage,
            targetCategory,
            applicableCategory,
            couponCode,
            applyToProducts,
            productId,
        } = payload;

        if (!title) {
            throw ApiError.badRequest('Offer title is required');
        }

        const resolvedCat = targetCategory || applicableCategory || 'All';
        const newOffer = {
            id: `off-${Date.now()}`,
            title,
            subtitle: subtitle || 'Limited period harvest celebration offer',
            badgeText: badgeText || `${discountPercentage || 15}% OFF`,
            discountPercentage: Number(discountPercentage || 15),
            targetCategory: resolvedCat,
            couponCode: couponCode ? String(couponCode).toUpperCase() : undefined,
            isActive: true,
        };

        offersStore.unshift(newOffer);

        if (productId) {
            const prod = productsStore.find((p) => p._id === productId);
            if (prod) {
                prod.promotionalOfferTag = newOffer.badgeText;
            }
        } else if (applyToProducts) {
            productsStore.forEach((p) => {
                if (resolvedCat.toLowerCase() === 'all' || p.category.toLowerCase() === resolvedCat.toLowerCase()) {
                    p.promotionalOfferTag = newOffer.badgeText;
                }
            });
        }

        return { ...newOffer, _id: newOffer.id, applicableCategory: resolvedCat };
    }

    static async deleteOffer({ id }) {
        const idx = offersStore.findIndex((o) => o.id === id);
        if (idx === -1) {
            throw ApiError.notFound('Offer not found');
        }
        offersStore.splice(idx, 1);
        return { deleted: true, id };
    }

    // 5 & 6. Shipping Provider Config & 2-Way Webhooks
    static async getShippingConfig() {
        let logs = webhookLogsStore;
        if (mongoose.connection.readyState === 1) {
            const [doc, dbLogs] = await Promise.all([
                ShippingConfig.findOne().sort({ updatedAt: -1 }).lean(),
                WebhookLog.find().sort({ createdAt: -1 }).limit(100).lean(),
            ]);
            if (doc) {
                if (doc.providerName !== undefined) shippingConfigStore.providerName = doc.providerName;
                if (doc.rehbarpostApiUrl !== undefined) shippingConfigStore.rehbarpostApiUrl = doc.rehbarpostApiUrl;
                if (doc.rehbarpostApiKey !== undefined) shippingConfigStore.rehbarpostApiKey = doc.rehbarpostApiKey;
                if (doc.rehbarpostWarehouseId !== undefined) shippingConfigStore.rehbarpostWarehouseId = doc.rehbarpostWarehouseId;
                if (doc.outboundWebhookUrl !== undefined) shippingConfigStore.outboundWebhookUrl = doc.outboundWebhookUrl;
                if (doc.secretToken !== undefined) shippingConfigStore.secretToken = doc.secretToken;
                if (doc.isEnabled !== undefined) shippingConfigStore.isEnabled = doc.isEnabled;
                if (doc.autoPushOnNewOrder !== undefined) shippingConfigStore.autoPushOnNewOrder = doc.autoPushOnNewOrder;
            }
            if (Array.isArray(dbLogs)) {
                logs = dbLogs;
            }
        }
        return {
            config: shippingConfigStore,
            logs: logs.map(formatWebhookLogForAdmin),
        };
    }

    static async updateShippingConfig(updates) {
        const {
            providerName,
            rehbarpostApiUrl,
            rehbarpostApiKey,
            rehbarpostWarehouseId,
            outboundWebhookUrl,
            secretToken,
            isEnabled,
            autoPushOnNewOrder,
        } = updates;
        if (providerName !== undefined) shippingConfigStore.providerName = providerName;
        if (rehbarpostApiUrl !== undefined) shippingConfigStore.rehbarpostApiUrl = String(rehbarpostApiUrl).trim();
        if (rehbarpostApiKey !== undefined) shippingConfigStore.rehbarpostApiKey = String(rehbarpostApiKey).trim();
        if (rehbarpostWarehouseId !== undefined) shippingConfigStore.rehbarpostWarehouseId = String(rehbarpostWarehouseId).trim();
        if (outboundWebhookUrl !== undefined) shippingConfigStore.outboundWebhookUrl = outboundWebhookUrl;
        if (secretToken !== undefined) shippingConfigStore.secretToken = secretToken;
        if (isEnabled !== undefined) shippingConfigStore.isEnabled = Boolean(isEnabled);
        if (autoPushOnNewOrder !== undefined) shippingConfigStore.autoPushOnNewOrder = Boolean(autoPushOnNewOrder);

        if (mongoose.connection.readyState === 1) {
            const existing = await ShippingConfig.findOne().sort({ updatedAt: -1 });
            if (existing) {
                Object.assign(existing, shippingConfigStore);
                await existing.save();
            } else {
                await ShippingConfig.create(shippingConfigStore);
            }
        }

        return shippingConfigStore;
    }

    static async manualPushOrderWebhook({ orderId }) {
        const order = ordersStore.find(
            (o) => o.orderNumber === orderId || o.orderId === orderId || o._id === orderId
        );
        if (!order) {
            throw ApiError.notFound('Order not found');
        }

        const logEntry = await dispatchOutboundOrderWebhook(order);
        return {
            order: formatOrderForAdmin(order),
            webhookLog: logEntry ? formatWebhookLogForAdmin(logEntry) : null,
        };
    }

    static async handleIncomingShippingWebhook({ headers, body }) {
        const incomingSecret =
            headers['x-shipping-webhook-secret'] ||
            headers['authorization']?.replace('Bearer ', '') ||
            body.secretToken;

        if (shippingConfigStore.secretToken && incomingSecret !== shippingConfigStore.secretToken) {
            const unauthorizedLog = {
                id: `wh-log-${Date.now()}`,
                direction: 'INBOUND',
                event: 'shipment.unauthorized',
                orderNumber: body?.orderNumber || body?.orderId || 'UNKNOWN',
                targetUrl: '/api/webhooks/shipping',
                statusCode: 401,
                payload: body,
                response: { success: false, message: 'Invalid x-shipping-webhook-secret token' },
                timestamp: new Date().toISOString(),
            };
            webhookLogsStore.unshift(unauthorizedLog);
            throw ApiError.unauthorized('Unauthorized shipping webhook: Invalid x-shipping-webhook-secret header');
        }

        const targetOrderId = body.orderNumber || body.orderId;
        const { status, providerStatus, trackingNumber, courierName, note, location } = body;
        if (!targetOrderId) {
            throw ApiError.badRequest('orderId or orderNumber is required in webhook payload');
        }

        const order = ordersStore.find(
            (o) => o.orderNumber === targetOrderId || o.orderId === targetOrderId || o._id === targetOrderId
        );
        if (!order) {
            throw ApiError.notFound(`Order ${targetOrderId} not found`);
        }

        const rawStatus = String(status || providerStatus || '').toUpperCase();
        let mappedStatus = order.orderStatus;
        if (rawStatus.includes('PACK') || rawStatus === 'PICKED_UP' || rawStatus === 'MANIFESTED') {
            mappedStatus = 'Srinagar Cold-Packing';
        } else if (rawStatus.includes('SHIP') || rawStatus === 'IN_TRANSIT' || rawStatus === 'DISPATCHED') {
            mappedStatus = 'Shipped';
        } else if (rawStatus.includes('OUT') || rawStatus === 'OUT_FOR_DELIVERY') {
            mappedStatus = 'Out for Delivery';
        } else if (rawStatus.includes('DELIVER') || rawStatus === 'DELIVERED') {
            mappedStatus = 'Delivered';
            order.paymentStatus = 'Paid';
        } else if (rawStatus.includes('CANCEL') || rawStatus === 'RTO' || rawStatus === 'CANCELLED') {
            mappedStatus = 'Cancelled';
        } else if (
            ['Confirmed', 'Srinagar Cold-Packing', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'].includes(
                status
            )
        ) {
            mappedStatus = status;
        }

        order.orderStatus = mappedStatus;
        if (trackingNumber) order.trackingNumber = trackingNumber;
        if (courierName) order.courierName = courierName;
        order.webhookSynced = true;

        if (!Array.isArray(order.statusHistory)) {
            order.statusHistory = [];
        }
        order.statusHistory.push({
            status: mappedStatus,
            note:
                note ||
                `Shipping provider webhook update (${rawStatus || mappedStatus})${location ? ` at ${location}` : ''}`,
            updatedBy: courierName || shippingConfigStore.providerName || 'Shipping Provider Webhook',
            timestamp: new Date().toISOString(),
        });

        const responsePayload = {
            orderNumber: order.orderNumber || order.orderId,
            orderId: order.orderNumber || order.orderId,
            updatedOrderStatus: order.orderStatus,
            trackingNumber: order.trackingNumber,
            timestamp: new Date().toISOString(),
            order: formatOrderForAdmin(order),
        };

        webhookLogsStore.unshift({
            id: `wh-log-${Date.now()}`,
            direction: 'INBOUND',
            event: `shipment.${rawStatus.toLowerCase() || 'status_updated'}`,
            orderNumber: order.orderNumber || order.orderId,
            targetUrl: '/api/webhooks/shipping',
            statusCode: 200,
            payload: body,
            response: responsePayload,
            timestamp: new Date().toISOString(),
        });

        return responsePayload;
    }

    // 7. Orders Management
    static async getOrders() {
        if (mongoose.connection.readyState === 1) {
            const dbOrders = await Order.find().sort({ createdAt: -1 }).lean();
            return dbOrders.map(formatOrderForAdmin);
        }
        return ordersStore.map(formatOrderForAdmin);
    }

    static async syncOrderToRehbarPost({ orderId }) {
        let order = null;
        if (mongoose.connection.readyState === 1) {
            const query = mongoose.Types.ObjectId.isValid(orderId)
                ? { $or: [{ orderNumber: orderId }, { _id: orderId }] }
                : { orderNumber: orderId };
            order = await Order.findOne(query).lean();
        }
        if (!order) {
            order = ordersStore.find(
                (o) => o.orderNumber === orderId || o.orderId === orderId || String(o._id) === String(orderId)
            );
        }
        if (!order) {
            throw ApiError.notFound('Order not found');
        }

        const result = await RehbarPostService.createOrder(order);
        if (!result.success) {
            throw ApiError.badRequest(result.message || 'Failed to sync order to RehbarPost');
        }
        return {
            ...result,
            order: formatOrderForAdmin(order),
        };
    }

    static async syncAllOrdersToRehbarPost() {
        return await RehbarPostService.syncAllUnsyncedOrders();
    }

    static async syncRehbarPostStatuses() {
        return await RehbarPostService.syncOrderStatuses();
    }

    static async updateOrderStatus({ id, payload }) {
        const { status, orderStatus, paymentStatus, trackingNumber, courierName, note } = payload;
        const nextStatus = status || orderStatus;

        let dbOrder = null;
        if (mongoose.connection.readyState === 1) {
            const query = mongoose.Types.ObjectId.isValid(id)
                ? { $or: [{ orderNumber: id }, { _id: id }] }
                : { orderNumber: id };
            dbOrder = await Order.findOne(query);
        }

        const storeOrder = ordersStore.find(
            (o) => o.orderNumber === id || o.orderId === id || String(o._id) === String(id)
        );
        const order = dbOrder || storeOrder;
        if (!order) {
            throw ApiError.notFound('Order not found');
        }

        const applyUpdates = (target) => {
            if (nextStatus) target.orderStatus = nextStatus;
            if (paymentStatus) target.paymentStatus = paymentStatus;
            if (trackingNumber !== undefined) target.trackingNumber = trackingNumber;
            if (courierName !== undefined) target.courierName = courierName;
            if (!Array.isArray(target.statusHistory)) {
                target.statusHistory = [];
            }
            target.statusHistory.push({
                status: target.orderStatus,
                note: note || `Status updated manually to ${target.orderStatus} by Admin`,
                updatedBy: 'shoaibwani (Admin)',
                timestamp: new Date().toISOString(),
            });
        };

        applyUpdates(order);
        if (dbOrder && storeOrder && dbOrder !== storeOrder) {
            applyUpdates(storeOrder);
        }

        if (dbOrder) {
            await dbOrder.save();
            return formatOrderForAdmin(dbOrder.toObject());
        }

        return formatOrderForAdmin(order);
    }

    static async cancelOrder({ id, reason }) {
        let dbOrder = null;
        if (mongoose.connection.readyState === 1) {
            const query = mongoose.Types.ObjectId.isValid(id)
                ? { $or: [{ orderNumber: id }, { _id: id }] }
                : { orderNumber: id };
            dbOrder = await Order.findOne(query);
        }

        const storeOrder = ordersStore.find(
            (o) => o.orderNumber === id || o.orderId === id || String(o._id) === String(id)
        );
        const order = dbOrder || storeOrder;
        if (!order) {
            throw ApiError.notFound('Order not found');
        }

        const applyCancel = (target) => {
            target.orderStatus = 'Cancelled';
            if (target.paymentStatus === 'Paid') {
                target.paymentStatus = 'Refunded';
            }
            if (!Array.isArray(target.statusHistory)) {
                target.statusHistory = [];
            }
            target.statusHistory.push({
                status: 'Cancelled',
                note: reason || 'Order cancelled by Administrator',
                updatedBy: 'shoaibwani (Admin)',
                timestamp: new Date().toISOString(),
            });
        };

        applyCancel(order);
        if (dbOrder && storeOrder && dbOrder !== storeOrder) {
            applyCancel(storeOrder);
        }

        if (dbOrder) {
            await dbOrder.save();
            return formatOrderForAdmin(dbOrder.toObject());
        }

        return formatOrderForAdmin(order);
    }

    static async deleteOrder({ id }) {
        let dbOrder = null;
        if (mongoose.connection.readyState === 1) {
            const query = mongoose.Types.ObjectId.isValid(id)
                ? { $or: [{ orderNumber: id }, { _id: id }] }
                : { orderNumber: id };
            dbOrder = await Order.findOne(query);
        }

        const storeIdx = ordersStore.findIndex(
            (o) => o.orderNumber === id || o.orderId === id || String(o._id) === String(id)
        );
        const order = dbOrder || (storeIdx !== -1 ? ordersStore[storeIdx] : null);
        if (!order) {
            throw ApiError.notFound('Order not found');
        }
        if (order.orderStatus !== 'Cancelled') {
            throw ApiError.badRequest('Only cancelled orders can be deleted');
        }

        if (dbOrder) {
            await Order.deleteOne({ _id: dbOrder._id });
        }
        if (storeIdx !== -1) {
            ordersStore.splice(storeIdx, 1);
        }

        return { deleted: true, id: order.orderNumber || String(order._id) };
    }

    // 8. Customer Accounts & Password Management
    static async getUsers() {
        const isDbConnected = mongoose.connection.readyState === 1;
        const rawUsers = isDbConnected
            ? await User.find().sort({ createdAt: -1 }).lean()
            : usersStore;
        const allOrders = isDbConnected ? await Order.find().lean() : ordersStore;

        return rawUsers.map((u) => {
            const uid = String(u._id || u.id || '');
            const uEmail = u.email ? String(u.email).trim().toLowerCase() : '';
            const uPhone = u.phone ? String(u.phone).trim() : '';
            const uName = u.name ? String(u.name).trim().toLowerCase() : '';

            const userOrders = allOrders.filter(
                (o) =>
                    (uid && o.customerId && String(o.customerId) === uid) ||
                    (uEmail && (o.customerEmail?.toLowerCase() === uEmail || o.shippingAddress?.email?.toLowerCase() === uEmail)) ||
                    (uPhone && (o.shippingAddress?.phone === uPhone || o.customerPhone === uPhone || o.customer?.phone === uPhone)) ||
                    (uName && (o.shippingAddress?.fullName?.toLowerCase() === uName || o.customer?.fullName?.toLowerCase() === uName))
            );
            const { password: _, ...safeUser } = u;
            const totalSpent = userOrders.reduce((acc, o) => acc + (Number(o.total ?? o.totalAmount) || 0), 0);
            return {
                ...safeUser,
                _id: uid,
                joinedDate: u.joinedDate || (u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN') : 'Oct 2026'),
                loyaltyPoints: u.loyaltyPoints ?? u.chinarPoints ?? 250,
                orderCount: userOrders.length,
                ordersCount: userOrders.length,
                totalSpent,
            };
        });
    }

    static async updateUserPassword({ id, newPassword }) {
        if (!newPassword || String(newPassword).trim().length < 4) {
            throw ApiError.badRequest('New password must be at least 4 characters long');
        }

        const trimmedPassword = String(newPassword).trim();

        if (mongoose.connection.readyState === 1) {
            const query = mongoose.Types.ObjectId.isValid(id)
                ? { $or: [{ _id: id }, { email: String(id).toLowerCase() }] }
                : { email: String(id).toLowerCase() };
            const dbUser = await User.findOne(query);
            if (dbUser) {
                dbUser.password = trimmedPassword;
                await dbUser.save();
                const safeDbUser = dbUser.toObject();
                delete safeDbUser.password;
                return safeDbUser;
            }
        }

        const user = usersStore.find((u) => String(u._id) === String(id) || u.email === id);
        if (!user) {
            throw ApiError.notFound('Customer account not found');
        }

        user.password = trimmedPassword;
        const { password: _, ...safeUser } = user;
        return safeUser;
    }
}

export default AdminService;
