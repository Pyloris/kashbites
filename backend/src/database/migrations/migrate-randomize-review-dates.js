import { pathToFileURL } from 'url';
import mongoose from 'mongoose';
import { connectDB } from '../connect.js';
import { Review } from '../models/reviews.model.js';

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function formatRelativeDate(timestampMs, nowMs) {
    const diffDays = Math.max(1, Math.floor((nowMs - timestampMs) / ONE_DAY_MS));
    if (diffDays === 1) return '1 day ago';
    if (diffDays < 7) return `${diffDays} days ago`;
    const diffWeeks = Math.floor(diffDays / 7);
    if (diffWeeks === 1) return '1 week ago';
    if (diffDays < 30) return `${diffWeeks} weeks ago`;
    const diffMonths = Math.floor(diffDays / 30);
    if (diffMonths === 1) return '1 month ago';
    return `${diffMonths} months ago`;
}

function randomTimestampInRange(minMs, maxMs) {
    return minMs + Math.floor(Math.random() * (maxMs - minMs));
}

/**
 * Migration to spread existing review dates randomly across the past 3 months
 * (90 days) so reviews look authentic rather than clustered on a single day.
 * Automatically runs once on production/server boot via migration.worker.js.
 */
export async function runMigration() {
    await connectDB();

    const reviews = await Review.find({}).select('_id').lean();
    if (reviews.length === 0) {
        console.log('[Migration] No reviews found to randomize.');
        return { totalReviews: 0, updatedReviews: 0 };
    }

    const nowMs = Date.now();
    // Spread from 90 days ago up to 1 day ago
    const minMs = nowMs - NINETY_DAYS_MS;
    const maxMs = nowMs - ONE_DAY_MS;

    const bulkOps = reviews.map((review) => {
        const tsMs = randomTimestampInRange(minMs, maxMs);
        const createdAt = new Date(tsMs);
        const dateLabel = formatRelativeDate(tsMs, nowMs);

        return {
            updateOne: {
                filter: { _id: review._id },
                update: {
                    $set: {
                        createdAt,
                        updatedAt: createdAt,
                        date: dateLabel,
                    },
                },
            },
        };
    });

    const result = await Review.collection.bulkWrite(bulkOps);
    console.log(
        `[Migration] Randomized review dates across past 3 months — Total: ${reviews.length}, Updated: ${result.modifiedCount}`
    );

    return {
        totalReviews: reviews.length,
        updatedReviews: result.modifiedCount,
    };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    runMigration()
        .then(async () => {
            await mongoose.disconnect().catch(() => {});
            process.exit(0);
        })
        .catch(async (err) => {
            console.error('[Migration] Randomize review dates failed:', err);
            await mongoose.disconnect().catch(() => {});
            process.exit(1);
        });
}
