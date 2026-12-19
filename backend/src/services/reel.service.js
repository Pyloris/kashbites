import mongoose from 'mongoose';
import { Reel } from '../database/models/reels.model.js';
import { ApiError } from '../errors/api-error.js';

const normalizeHandle = (handle = '') => String(handle).trim().replace(/^@+/, '');

const buildInstaUrl = (instaUrl, instaHandle) => {
    const cleanUrl = String(instaUrl || '').trim();
    if (cleanUrl) return cleanUrl;
    const cleanHandle = normalizeHandle(instaHandle);
    return cleanHandle ? `https://instagram.com/${cleanHandle}` : '';
};

export class ReelService {
    static async getPublicReels({ limit = 20 } = {}) {
        if (mongoose.connection.readyState !== 1) return [];
        const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
        return Reel.find({ isActive: true })
            .sort({ sortOrder: 1, createdAt: -1 })
            .limit(safeLimit)
            .lean();
    }

    static async adminGetAll() {
        if (mongoose.connection.readyState !== 1) return [];
        return Reel.find({})
            .sort({ sortOrder: 1, createdAt: -1 })
            .lean();
    }

    static async adminCreate(payload = {}) {
        const customerName = String(payload.customerName || '').trim();
        const title = String(payload.title || '').trim();
        const videoUrl = String(payload.videoUrl || '').trim();

        if (!customerName || !title || !videoUrl) {
            throw ApiError.badRequest('Customer name, title, and video are required');
        }

        const instaHandle = normalizeHandle(payload.instaHandle);
        const instaUrl = buildInstaUrl(payload.instaUrl, instaHandle);

        const created = await Reel.create({
            customerName,
            instaHandle,
            instaUrl,
            title,
            description: String(payload.description || '').trim(),
            videoUrl,
            thumbnailUrl: String(payload.thumbnailUrl || '').trim(),
            productId: String(payload.productId || '').trim(),
            isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : true,
            sortOrder: Number.isFinite(Number(payload.sortOrder)) ? Number(payload.sortOrder) : 0,
        });

        return created.toObject();
    }

    static async adminUpdate({ id, payload = {} }) {
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            throw ApiError.badRequest('Valid reel ID is required');
        }

        const existing = await Reel.findById(id).lean();
        if (!existing) {
            throw ApiError.notFound('Reel not found');
        }

        const updates = {};
        if (payload.customerName !== undefined) {
            const val = String(payload.customerName).trim();
            if (!val) throw ApiError.badRequest('Customer name cannot be empty');
            updates.customerName = val;
        }
        if (payload.title !== undefined) {
            const val = String(payload.title).trim();
            if (!val) throw ApiError.badRequest('Title cannot be empty');
            updates.title = val;
        }
        if (payload.videoUrl !== undefined) {
            const val = String(payload.videoUrl).trim();
            if (!val) throw ApiError.badRequest('Video URL cannot be empty');
            updates.videoUrl = val;
        }
        if (payload.description !== undefined) updates.description = String(payload.description).trim();
        if (payload.thumbnailUrl !== undefined) updates.thumbnailUrl = String(payload.thumbnailUrl).trim();
        if (payload.productId !== undefined) updates.productId = String(payload.productId).trim();
        if (payload.isActive !== undefined) updates.isActive = Boolean(payload.isActive);
        if (payload.sortOrder !== undefined && Number.isFinite(Number(payload.sortOrder))) {
            updates.sortOrder = Number(payload.sortOrder);
        }

        const nextHandle = payload.instaHandle !== undefined
            ? normalizeHandle(payload.instaHandle)
            : existing.instaHandle;
        if (payload.instaHandle !== undefined) updates.instaHandle = nextHandle;
        if (payload.instaUrl !== undefined || payload.instaHandle !== undefined) {
            updates.instaUrl = buildInstaUrl(
                payload.instaUrl !== undefined ? payload.instaUrl : existing.instaUrl,
                nextHandle
            );
        }

        const updated = await Reel.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
        return updated;
    }

    static async adminDelete({ id }) {
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            throw ApiError.badRequest('Valid reel ID is required');
        }
        const existing = await Reel.findById(id).lean();
        if (!existing) {
            throw ApiError.notFound('Reel not found');
        }
        await Reel.deleteOne({ _id: id });
        return { deleted: true, _id: id };
    }
}

export default ReelService;
