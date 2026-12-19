import mongoose, { Schema } from 'mongoose';

const ReelSchema = new Schema(
    {
        customerName: { type: String, required: true, trim: true },
        instaHandle: { type: String, default: '', trim: true },
        instaUrl: { type: String, default: '', trim: true },
        title: { type: String, required: true, trim: true },
        description: { type: String, default: '', trim: true },
        videoUrl: { type: String, required: true, trim: true },
        thumbnailUrl: { type: String, default: '', trim: true },
        productId: { type: String, default: '', trim: true },
        isActive: { type: Boolean, default: true },
        sortOrder: { type: Number, default: 0 },
    },
    { timestamps: true }
);

export const Reel = mongoose.models.Reel || mongoose.model('Reel', ReelSchema);

export default Reel;
