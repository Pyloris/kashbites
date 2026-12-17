import { Worker } from 'bullmq';
import { redisConnection } from '../config/redis.js';
import { SEED_QUEUE_NAME } from '../queues/seed.queue.js';
import { connectDb } from '../database/connect.js';
import { Admin } from '../database/models/admins.model.js';
import { adminsStore } from '../data/store.js';

let seedWorker = null;

/**
 * Validate that the configured admin password meets minimum production strength:
 * - At least 12 characters
 * - Contains uppercase, lowercase, digit, and special character
 */
export const isStrongAdminPassword = (password) => {
    if (typeof password !== 'string' || password.length < 12) return false;
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasDigit = /\d/.test(password);
    const hasSpecial = /[^A-Za-z0-9]/.test(password);
    return hasUpper && hasLower && hasDigit && hasSpecial;
};

/**
 * Production bootstrap: only ensures the default admin account exists if no admin
 * is present in MongoDB and a strong ADMIN_DEFAULT_PASSWORD is configured.
 * Does NOT seed any demo products, categories, reviews, coupons, offers, or orders.
 */
export const executeSeed = async () => {
    await connectDb();

    const existingAdmins = await Admin.countDocuments();
    if (existingAdmins > 0) {
        console.log(`[Worker:Seed] Admin account already exists (${existingAdmins} found). Skipping seed.`);
        return { skipped: true, existingAdmins };
    }

    const defaultAdmin = adminsStore[0];
    if (!defaultAdmin || !defaultAdmin.username || !defaultAdmin.password) {
        console.warn('[Worker:Seed] No ADMIN_DEFAULT_USER / ADMIN_DEFAULT_PASSWORD configured. Skipping admin seed.');
        return { skipped: true, reason: 'No default admin configured' };
    }

    if (!isStrongAdminPassword(defaultAdmin.password)) {
        console.error(
            '[Worker:Seed] Refusing to seed admin account: ADMIN_DEFAULT_PASSWORD must be at least 12 characters and include uppercase, lowercase, numeric, and special characters.'
        );
        return { skipped: true, reason: 'Weak ADMIN_DEFAULT_PASSWORD' };
    }

    const { _id, ...cleanAdmin } = defaultAdmin;
    await Admin.create(cleanAdmin);

    console.log(`[Worker:Seed] Seeded initial admin account '${cleanAdmin.username}'. No demo data seeded.`);
    return {
        success: true,
        seeded: {
            admins: 1,
        },
    };
};

/**
 * Initializes and starts the BullMQ seed worker.
 */
export const startSeedWorker = async () => {
    if (seedWorker) {
        return seedWorker;
    }

    console.log(`[Worker:Seed] Initializing BullMQ seed worker on queue '${SEED_QUEUE_NAME}'...`);

    seedWorker = new Worker(
        SEED_QUEUE_NAME,
        async (job) => {
            console.log(`[Worker:Seed] Processing seed job ${job.id} (${job.name})...`);
            return executeSeed();
        },
        {
            connection: redisConnection,
            concurrency: 1,
        }
    );

    seedWorker.on('completed', (job, returnvalue) => {
        console.log(`[Worker:Seed] Job ${job.id} finished successfully:`, returnvalue);
    });

    seedWorker.on('failed', (job, err) => {
        console.error(`[Worker:Seed] Job ${job?.id} failed:`, err?.message || err);
    });

    console.log(`[Worker:Seed] BullMQ seed worker active and listening for seed jobs.`);
    return seedWorker;
};

export default startSeedWorker;
