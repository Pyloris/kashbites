import { runPendingMigrations } from '../workers/migration.worker.js';

/**
 * Startup-only cron that runs any unrecorded database migrations once on boot.
 */
export const migrationStartupCron = async () => {
    const startTime = Date.now();
    console.log(`[CRON:Migration] Startup migration check started at ${new Date().toISOString()}`);

    try {
        const summary = await runPendingMigrations();
        if (!summary.skipped) {
            console.log(
                `[CRON:Migration] Finished in ${Date.now() - startTime}ms (executed: ${summary.executed.length}, failed: ${summary.failed.length})`
            );
        }
        return summary;
    } catch (err) {
        console.error('[CRON:Migration] Startup migration execution failed:', err.message);
        return { skipped: false, executed: [], failed: [{ error: err.message }] };
    }
};

export default migrationStartupCron;
