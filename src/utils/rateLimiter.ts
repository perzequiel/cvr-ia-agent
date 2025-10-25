/**
 * Rate limiter utility
 * Prevents spam by limiting requests per user in a time window
 */

import { config } from '../config.js';
import { logger } from '../services/logger.js';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

/**
 * Simple in-memory rate limiter
 */
export class RateLimiter {
  private limits: Map<string, RateLimitEntry>;
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests?: number, windowMs?: number) {
    this.limits = new Map();
    this.maxRequests = maxRequests || config.rateLimit.maxRequests;
    this.windowMs = windowMs || config.rateLimit.windowMs;

    // Clean up expired entries every minute
    setInterval(() => this.cleanup(), 60000);
  }

  /**
   * Check if a user is within rate limits
   */
  isAllowed(userId: string): boolean {
    const now = Date.now();
    const entry = this.limits.get(userId);

    // No entry or expired window - allow and create new entry
    if (!entry || now > entry.resetAt) {
      this.limits.set(userId, {
        count: 1,
        resetAt: now + this.windowMs,
      });
      return true;
    }

    // Within window - check count
    if (entry.count < this.maxRequests) {
      entry.count++;
      return true;
    }

    // Rate limit exceeded
    logger.warn(
      {
        userId,
        count: entry.count,
        resetAt: new Date(entry.resetAt),
      },
      'Rate limit exceeded'
    );
    return false;
  }

  /**
   * Get remaining requests for a user
   */
  getRemaining(userId: string): number {
    const entry = this.limits.get(userId);
    if (!entry || Date.now() > entry.resetAt) {
      return this.maxRequests;
    }
    return Math.max(0, this.maxRequests - entry.count);
  }

  /**
   * Get reset time for a user
   */
  getResetTime(userId: string): Date | null {
    const entry = this.limits.get(userId);
    if (!entry || Date.now() > entry.resetAt) {
      return null;
    }
    return new Date(entry.resetAt);
  }

  /**
   * Manually reset rate limit for a user
   */
  reset(userId: string): void {
    this.limits.delete(userId);
    logger.info({ userId }, 'Rate limit reset');
  }

  /**
   * Clean up expired entries
   */
  private cleanup(): void {
    const now = Date.now();
    let cleaned = 0;

    for (const [userId, entry] of this.limits.entries()) {
      if (now > entry.resetAt) {
        this.limits.delete(userId);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      logger.debug({ cleaned }, 'Rate limiter cleanup completed');
    }
  }

  /**
   * Get current statistics
   */
  getStats(): { totalUsers: number; activeUsers: number } {
    const now = Date.now();
    let activeUsers = 0;

    for (const entry of this.limits.values()) {
      if (now <= entry.resetAt) {
        activeUsers++;
      }
    }

    return {
      totalUsers: this.limits.size,
      activeUsers,
    };
  }
}

/**
 * Singleton instance
 */
export const rateLimiter = new RateLimiter();
