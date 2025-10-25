/**
 * Main server file
 * Bootstraps the Elysia server with all routes and middleware
 */

import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { swagger } from '@elysiajs/swagger';
import { config } from './config.js';
import { logger } from './services/logger.js';
import { connectDatabase, MemoryManager, closeDatabase } from './models/memory.js';
import { createWhatsAppAgent } from './agents/whatsappAgent.js';
import { healthRoutes } from './api/health.js';
import { createWebhookRoutes } from './api/webhook.js';

/**
 * Initialize application
 */
async function bootstrap() {
  try {
    logger.info('Starting WhatsApp Agent server...');

    // Connect to MongoDB
    const db = await connectDatabase();
    logger.info('Database connected');

    // Initialize memory manager and agent
    const memoryManager = new MemoryManager(db);
    const agent = createWhatsAppAgent(memoryManager);
    logger.info('Agent initialized');

    // Create Elysia app
    const app = new Elysia()
      // Add CORS support
      .use(
        cors({
          origin: true,
          methods: ['GET', 'POST'],
        })
      )

      // Add Swagger documentation
      .use(
        swagger({
          documentation: {
            info: {
              title: 'WhatsApp Agent API',
              version: '1.0.0',
              description: 'Conversational AI agent for WhatsApp Business',
            },
            tags: [
              { name: 'Webhook', description: 'WhatsApp webhook endpoints' },
              { name: 'Health', description: 'Health check endpoints' },
            ],
          },
        })
      )

      // Request logging middleware
      .onRequest(({ request }) => {
        logger.debug(
          {
            method: request.method,
            url: request.url,
          },
          'Incoming request'
        );
      })

      // Error handling middleware
      .onError(({ error, code, set }) => {
        logger.error({ err: error, code }, 'Request error');

        if (code === 'NOT_FOUND') {
          set.status = 404;
          return { error: 'Route not found' };
        }

        if (code === 'VALIDATION') {
          set.status = 400;
          return { error: 'Validation error', details: error.message };
        }

        set.status = 500;
        return { error: 'Internal server error' };
      })

      // Root endpoint
      .get('/', () => ({
        name: 'WhatsApp Agent',
        version: '1.0.0',
        status: 'running',
        timestamp: new Date().toISOString(),
      }))

      // Mount routes
      .use(healthRoutes)
      .use(createWebhookRoutes(agent))

      // Start server
      .listen(config.port);

    logger.info(
      {
        port: config.port,
        env: config.nodeEnv,
        llmProvider: config.llm.provider,
      },
      `🚀 Server running at http://${app.server?.hostname}:${app.server?.port}`
    );

    // Graceful shutdown
    const shutdown = async () => {
      logger.info('Shutting down gracefully...');
      try {
        await closeDatabase();
        process.exit(0);
      } catch (error) {
        logger.error({ err: error }, 'Error during shutdown');
        process.exit(1);
      }
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);

    return app;
  } catch (error) {
    logger.error({ err: error }, 'Failed to start server');
    process.exit(1);
  }
}

// Start the application
bootstrap();
