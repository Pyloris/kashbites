import mongoose, { Schema } from 'mongoose';

const MigrationSchema = new Schema(
    {
        name: { type: String, required: true, unique: true },
        status: { type: String, enum: ['completed', 'failed'], default: 'completed' },
        executedAt: { type: Date, default: Date.now },
        durationMs: { type: Number },
        result: { type: Schema.Types.Mixed },
    },
    { timestamps: true }
);

export const Migration = mongoose.models.Migration || mongoose.model('Migration', MigrationSchema);

export default Migration;
