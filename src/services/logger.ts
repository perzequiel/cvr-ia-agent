/**
 * Logger service using Pino
 * Fast and minimal logging with pretty formatting in development
 */

import pino from 'pino';
import { config } from '../config.js';

const isDevelopment = config.nodeEnv === 'development';

/**
 * Create logger instance with appropriate configuration
 */
export const logger = pino({
  level: config.logging.level,
  transport: isDevelopment
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'HH:MM:ss Z',
          ignore: 'pid,hostname',
          singleLine: false,
        },
      }
    : undefined,
  redact: {
    paths: ['*.token', '*.apiKey', '*.password', 'req.headers.authorization'],
    remove: true,
  },
  serializers: {
    err: pino.stdSerializers.err,
    req: pino.stdSerializers.req,
    res: pino.stdSerializers.res,
  },
});

/**
 * Create child logger with additional context
 */
export function createLogger(context: Record<string, unknown>) {
  return logger.child(context);
}

/**
 * Log performance metrics
 */
export function logPerformance(operation: string, duration: number, metadata?: Record<string, unknown>) {
  logger.info(
    {
      operation,
      duration,
      ...metadata,
    },
    `${operation} completed in ${duration}ms`
  );
}

/**
 * Log error with context
 */
export function logError(error: Error, context?: Record<string, unknown>) {
  logger.error(
    {
      err: error,
      ...context,
    },
    error.message
  );
}

/**
 * Sanitize text to remove sensitive data before logging
 */
export function sanitize(text: string): string {
  // Remove potential tokens, API keys, and sensitive patterns
  return text
    .replace(/\b[A-Za-z0-9_-]{20,}\b/g, '***REDACTED***')
    .replace(/Bearer\s+[^\s]+/gi, 'Bearer ***REDACTED***')
    .replace(/\b[\w-]+@[\w-]+\.[\w-]+\b/g, '***EMAIL***');
}

export default logger;
