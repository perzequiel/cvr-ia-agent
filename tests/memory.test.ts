/**
 * Memory Manager Tests
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { MongoClient, Db } from 'mongodb';
import { MemoryManager } from '../src/models/memory.js';

describe('MemoryManager', () => {
  let client: MongoClient;
  let db: Db;
  let memoryManager: MemoryManager;

  beforeAll(async () => {
    // Use in-memory MongoDB or test database
    const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/whatsapp-agent-test';
    client = new MongoClient(uri);
    await client.connect();
    db = client.db();
    memoryManager = new MemoryManager(db);

    // Clear test data
    await db.collection('messages').deleteMany({});
    await db.collection('sessions').deleteMany({});
  });

  afterAll(async () => {
    await client.close();
  });

  it('should save a message', async () => {
    await memoryManager.saveMessage('user123', 'user', 'Hello bot!');

    const messages = await memoryManager.getHistory('user123');
    expect(messages).toHaveLength(1);
    expect(messages[0].content).toBe('Hello bot!');
    expect(messages[0].role).toBe('user');
  });

  it('should retrieve conversation history', async () => {
    await memoryManager.saveMessage('user456', 'user', 'First message');
    await memoryManager.saveMessage('user456', 'assistant', 'First response');
    await memoryManager.saveMessage('user456', 'user', 'Second message');

    const messages = await memoryManager.getHistory('user456');
    expect(messages).toHaveLength(3);
    expect(messages[0].content).toBe('First message');
    expect(messages[2].content).toBe('Second message');
  });

  it('should limit history results', async () => {
    const userId = 'user789';

    // Add 5 messages
    for (let i = 0; i < 5; i++) {
      await memoryManager.saveMessage(userId, 'user', `Message ${i}`);
    }

    const messages = await memoryManager.getHistory(userId, 3);
    expect(messages).toHaveLength(3);
  });

  it('should get message count', async () => {
    const userId = 'user_count';
    await memoryManager.saveMessage(userId, 'user', 'Message 1');
    await memoryManager.saveMessage(userId, 'assistant', 'Response 1');

    const count = await memoryManager.getMessageCount(userId);
    expect(count).toBe(2);
  });

  it('should clear history for a user', async () => {
    const userId = 'user_clear';
    await memoryManager.saveMessage(userId, 'user', 'Message 1');
    await memoryManager.saveMessage(userId, 'assistant', 'Response 1');

    const deletedCount = await memoryManager.clearHistory(userId);
    expect(deletedCount).toBeGreaterThan(0);

    const messages = await memoryManager.getHistory(userId);
    expect(messages).toHaveLength(0);
  });

  it('should create and update session', async () => {
    const userId = 'user_session';
    await memoryManager.saveMessage(userId, 'user', 'Test message');

    const session = await memoryManager.getSession(userId);
    expect(session).toBeDefined();
    expect(session?.userId).toBe(userId);
    expect(session?.messageCount).toBeGreaterThan(0);
  });

  it('should format history for LangChain', async () => {
    const userId = 'user_format';
    await memoryManager.saveMessage(userId, 'user', 'Hello');
    await memoryManager.saveMessage(userId, 'assistant', 'Hi there!');

    const formatted = await memoryManager.getFormattedHistory(userId);
    expect(formatted).toHaveLength(2);
    expect(formatted[0]).toHaveProperty('role');
    expect(formatted[0]).toHaveProperty('content');
  });
});
