/**
 * Message deduplication utility
 * Prevents processing duplicate messages from WhatsApp webhooks
 */

import { logger } from '../services/logger.js';

interface DedupeEntry {
  timestamp: number;
}

/**
 * Message deduplicator
 */
export class MessageDeduplicator {
  private processed: Map<string, DedupeEntry>;
  private readonly ttlMs: number;

  constructor(ttlMs: number = 300000) {
    // Default 5 minutes TTL
    this.processed = new Map();
    this.ttlMs = ttlMs;

    // Clean up expired entries every minute
    setInterval(() => this.cleanup(), 60000);
  }

  /**
   * Check if a message has already been processed
   */
  isDuplicate(messageId: string): boolean {
    const entry = this.processed.get(messageId);
    const now = Date.now();

    // Check if entry exists and is still valid
    if (entry && now - entry.timestamp < this.ttlMs) {
      logger.warn({ messageId }, 'Duplicate message detected');
      return true;
    }

    // Mark as processed
    this.processed.set(messageId, { timestamp: now });
    return false;
  }

  /**
   * Manually mark a message as processed
   */
  markAsProcessed(messageId: string): void {
    this.processed.set(messageId, { timestamp: Date.now() });
  }

  /**
   * Check if message is from bot (to prevent loops)
   */
  isFromBot(message: any): boolean {
    // WhatsApp API doesn't send webhooks for messages sent by the bot,
    // but we add this as an extra safety layer
    return message.from === message.to || message.is_from_me === true;
  }

  /**
   * Clean up expired entries
   */
  private cleanup(): void {
    const now = Date.now();
    let cleaned = 0;

    for (const [messageId, entry] of this.processed.entries()) {
      if (now - entry.timestamp >= this.ttlMs) {
        this.processed.delete(messageId);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      logger.debug({ cleaned }, 'Deduplicator cleanup completed');
    }
  }

  /**
   * Get statistics
   */
  getStats(): { totalMessages: number; activeMessages: number } {
    const now = Date.now();
    let activeMessages = 0;

    for (const entry of this.processed.values()) {
      if (now - entry.timestamp < this.ttlMs) {
        activeMessages++;
      }
    }

    return {
      totalMessages: this.processed.size,
      activeMessages,
    };
  }

  /**
   * Clear all entries
   */
  clear(): void {
    this.processed.clear();
    logger.info('Deduplicator cleared');
  }
}

/**
 * Singleton instance
 */
export const messageDeduplicator = new MessageDeduplicator();
