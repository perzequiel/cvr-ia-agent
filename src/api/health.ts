/**
 * Health check endpoint
 * Provides system status and diagnostics
 */

import { Elysia } from 'elysia';
import { getDatabase } from '../models/memory.js';
import { rateLimiter } from '../utils/rateLimiter.js';
import { messageDeduplicator } from '../utils/dedupe.js';
import { templateManager } from '../utils/templateManager.js';
import { logger } from '../services/logger.js';

export const healthRoutes = new Elysia({ prefix: '/health' })
  /**
   * Basic health check
   */
  .get('/', async () => {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  })

  /**
   * Detailed system status
   */
  .get('/status', async () => {
    const startTime = Date.now();

    try {
      // Check MongoDB connection
      const db = getDatabase();
      await db.admin().ping();
      const dbStatus = 'connected';

      // Get statistics
      const rateLimiterStats = rateLimiter.getStats();
      const deduplicatorStats = messageDeduplicator.getStats();
      const templateStats = templateManager.getStats();

      const duration = Date.now() - startTime;

      return {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        responseTime: duration,
        components: {
          database: {
            status: dbStatus,
          },
          rateLimiter: rateLimiterStats,
          deduplicator: deduplicatorStats,
          templates: templateStats,
        },
        memory: {
          usage: process.memoryUsage(),
        },
      };
    } catch (error) {
      logger.error({ err: error }, 'Health check failed');

      return {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  })

  /**
   * Readiness probe (for Kubernetes/Docker)
   */
  .get('/ready', async () => {
    try {
      const db = getDatabase();
      await db.admin().ping();

      return {
        ready: true,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        ready: false,
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Database not ready',
      };
    }
  })

  /**
   * Liveness probe (for Kubernetes/Docker)
   */
  .get('/live', () => {
    return {
      alive: true,
      timestamp: new Date().toISOString(),
    };
  });
