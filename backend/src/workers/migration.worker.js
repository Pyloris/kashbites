import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import mongoose from 'mongoose';
import { Migration } from '../database/models/migrations.model.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const MIGRATIONS_DIR = path.resolve(__dirname, '../database/migrations');

/**
 * Discovers migration files in database/migrations, skips any already recorded
 * as completed in the `migrations` collection, runs new ones, and records them.
 */
export const runPendingMigrations = async ({ migrationsDir = MIGRATIONS_DIR } = {}) => {
    if (mongoose.connection.readyState !== 1) {
        console.warn('[Worker:Migration] MongoDB is not connected. Skipping migrations.');
        return { skipped: true, executed: [], failed: [] };
    }

    let files = [];
    try {
        const entries = await fs.readdir(migrationsDir, { withFileTypes: true });
        files = entries
            .filter((e) => e.isFile() && e.name.endsWith('.js'))
            .map((e) => e.name)
            .sort();
    } catch (err) {
        console.error('[Worker:Migration] Failed to read migrations directory:', err.message);
        return { skipped: true, executed: [], failed: [], error: err.message };
    }

    if (files.length === 0) {
        console.log('[Worker:Migration] No migration files found.');
        return { skipped: false, executed: [], failed: [] };
    }

    const completedDocs = await Migration.find({ status: 'completed' }, 'name').lean();
    const completedSet = new Set(completedDocs.map((d) => d.name));

    const pendingFiles = files.filter((file) => !completedSet.has(file));
    if (pendingFiles.length === 0) {
        console.log('[Worker:Migration] All migrations are already up to date.');
        return { skipped: false, executed: [], failed: [] };
    }

    const executed = [];
    const failed = [];

    for (const fileName of pendingFiles) {
        const fullPath = path.join(migrationsDir, fileName);
        const startTime = Date.now();
        console.log(`[Worker:Migration] Running migration: ${fileName}`);

        try {
            const mod = await import(pathToFileURL(fullPath).href);
            const runner = mod.runMigration || mod.default;

            if (typeof runner !== 'function') {
                throw new Error(`Migration ${fileName} does not export runMigration() or default function`);
            }

            const result = await runner();
            const durationMs = Date.now() - startTime;

            await Migration.findOneAndUpdate(
                { name: fileName },
                {
                    $set: {
                        name: fileName,
                        status: 'completed',
                        executedAt: new Date(),
                        durationMs,
                        result: result ?? null,
                    },
                },
                { upsert: true, new: true }
            );

            executed.push({ name: fileName, durationMs, result });
            console.log(`[Worker:Migration] Completed ${fileName} in ${durationMs}ms`);
        } catch (err) {
            const durationMs = Date.now() - startTime;
            console.error(`[Worker:Migration] Migration ${fileName} failed:`, err);
            failed.push({ name: fileName, durationMs, error: err.message });
        }
    }

    return { skipped: false, executed, failed };
};

export default runPendingMigrations;
