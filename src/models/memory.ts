/**
 * MongoDB models for conversational memory
 * Handles persistent chat history per user
 */

import { MongoClient, Db, Collection, ObjectId } from 'mongodb';
import { config } from '../config.js';
import { logger } from '../services/logger.js';
import type { BaseMessage } from '@langchain/core/messages';

/**
 * Message stored in MongoDB
 */
export interface StoredMessage {
  _id?: ObjectId;
  userId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

/**
 * Conversation session
 */
export interface ConversationSession {
  _id?: ObjectId;
  userId: string;
  startedAt: Date;
  lastMessageAt: Date;
  messageCount: number;
  metadata?: Record<string, unknown>;
}

let client: MongoClient | null = null;
let db: Db | null = null;

/**
 * Connect to MongoDB
 */
export async function connectDatabase(): Promise<Db> {
  if (db) {
    return db;
  }

  try {
    client = new MongoClient(config.mongo.uri, {
      maxPoolSize: 10,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    await client.connect();
    db = client.db();

    // Create indexes
    await createIndexes(db);

    logger.info('MongoDB connected successfully');
    return db;
  } catch (error) {
    logger.error({ err: error }, 'Failed to connect to MongoDB');
    throw error;
  }
}

/**
 * Create database indexes for performance
 */
async function createIndexes(database: Db): Promise<void> {
  const messages = database.collection<StoredMessage>('messages');
  const sessions = database.collection<ConversationSession>('sessions');

  await Promise.all([
    messages.createIndex({ userId: 1, timestamp: -1 }),
    messages.createIndex({ timestamp: -1 }),
    sessions.createIndex({ userId: 1 }),
    sessions.createIndex({ lastMessageAt: -1 }),
  ]);

  logger.debug('Database indexes created');
}

/**
 * Get database instance
 */
export function getDatabase(): Db {
  if (!db) {
    throw new Error('Database not connected. Call connectDatabase() first.');
  }
  return db;
}

/**
 * Close database connection
 */
export async function closeDatabase(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
    logger.info('MongoDB connection closed');
  }
}

/**
 * Memory manager class for handling conversation history
 */
export class MemoryManager {
  private messagesCollection: Collection<StoredMessage>;
  private sessionsCollection: Collection<ConversationSession>;

  constructor(database?: Db) {
    const dbInstance = database || getDatabase();
    this.messagesCollection = dbInstance.collection<StoredMessage>('messages');
    this.sessionsCollection = dbInstance.collection<ConversationSession>('sessions');
  }

  /**
   * Save a message to the database
   */
  async saveMessage(
    userId: string,
    role: 'user' | 'assistant' | 'system',
    content: string,
    metadata?: Record<string, unknown>
  ): Promise<void> {
    const message: StoredMessage = {
      userId,
      role,
      content,
      timestamp: new Date(),
      metadata,
    };

    await this.messagesCollection.insertOne(message);
    await this.updateSession(userId);
  }

  /**
   * Get conversation history for a user
   */
  async getHistory(userId: string, limit: number = 20): Promise<StoredMessage[]> {
    return await this.messagesCollection
      .find({ userId })
      .sort({ timestamp: -1 })
      .limit(limit)
      .toArray()
      .then((messages) => messages.reverse());
  }

  /**
   * Get history formatted for LangChain
   */
  async getFormattedHistory(userId: string, limit: number = 20): Promise<Array<{ role: string; content: string }>> {
    const messages = await this.getHistory(userId, limit);
    return messages.map((msg) => ({
      role: msg.role === 'assistant' ? 'assistant' : 'user',
      content: msg.content,
    }));
  }

  /**
   * Clear history for a user
   */
  async clearHistory(userId: string): Promise<number> {
    const result = await this.messagesCollection.deleteMany({ userId });
    await this.sessionsCollection.deleteMany({ userId });
    return result.deletedCount;
  }

  /**
   * Update or create session for user
   */
  private async updateSession(userId: string): Promise<void> {
    await this.sessionsCollection.updateOne(
      { userId },
      {
        $set: {
          lastMessageAt: new Date(),
        },
        $setOnInsert: {
          startedAt: new Date(),
        },
        $inc: {
          messageCount: 1,
        },
      },
      { upsert: true }
    );
  }

  /**
   * Get session info for a user
   */
  async getSession(userId: string): Promise<ConversationSession | null> {
    return await this.sessionsCollection.findOne({ userId });
  }

  /**
   * Get message count for a user
   */
  async getMessageCount(userId: string): Promise<number> {
    return await this.messagesCollection.countDocuments({ userId });
  }

  /**
   * Clean old messages (older than specified days)
   */
  async cleanOldMessages(daysOld: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await this.messagesCollection.deleteMany({
      timestamp: { $lt: cutoffDate },
    });

    logger.info({ deletedCount: result.deletedCount }, `Cleaned old messages older than ${daysOld} days`);
    return result.deletedCount;
  }
}
