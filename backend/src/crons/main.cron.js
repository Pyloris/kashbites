import { connectDb } from '../database/connect.js';
import { migrationStartupCron } from './migration.cron.js';
import { orderSyncCron } from './order-sync.cron.js';
import { temporaryOrderCleanupCron } from './temporary-order-cleanup.cron.js';

// Initialize infrastructure
await connectDb();

// Run startup-only migrations before starting recurring crons
await migrationStartupCron();

// Register and schedule all crons
orderSyncCron();
temporaryOrderCleanupCron();

console.log('[CRON] Background cron daemon initialized and running.');
