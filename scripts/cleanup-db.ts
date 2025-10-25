#!/usr/bin/env bun

/**
 * Database cleanup script
 * Removes old messages and sessions
 */

import { connectDatabase, MemoryManager, closeDatabase } from '../src/models/memory.js';
import { logger } from '../src/services/logger.js';

async function cleanup() {
  try {
    logger.info('Starting database cleanup...');

    // Connect to database
    const db = await connectDatabase();
    const memoryManager = new MemoryManager(db);

    // Clean messages older than 30 days
    const daysOld = parseInt(process.argv[2]) || 30;
    const deletedCount = await memoryManager.cleanOldMessages(daysOld);

    logger.info(`Cleanup completed: ${deletedCount} messages deleted`);

    // Close connection
    await closeDatabase();

    process.exit(0);
  } catch (error) {
    logger.error({ err: error }, 'Cleanup failed');
    process.exit(1);
  }
}

cleanup();
