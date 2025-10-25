/**
 * WhatsApp Agent Tests
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { MongoClient, Db } from 'mongodb';
import { MemoryManager } from '../src/models/memory.js';
import { createWhatsAppAgent } from '../src/agents/whatsappAgent.js';

describe('WhatsAppAgent', () => {
  let client: MongoClient;
  let db: Db;
  let memoryManager: MemoryManager;
  let agent: ReturnType<typeof createWhatsAppAgent>;

  beforeAll(async () => {
    // Set up test environment variables for mock LLM
    process.env.LLM_PROVIDER = 'mock';
    process.env.LLM_API_KEY = 'test-key';

    const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/whatsapp-agent-test';
    client = new MongoClient(uri);
    await client.connect();
    db = client.db();
    memoryManager = new MemoryManager(db);
    agent = createWhatsAppAgent(memoryManager);

    // Clear test data
    await db.collection('messages').deleteMany({});
    await db.collection('sessions').deleteMany({});
  });

  afterAll(async () => {
    await client.close();
  });

  it('should process a simple message', async () => {
    const response = await agent.processMessage('test_user_1', 'Hello!');

    expect(response).toBeDefined();
    expect(typeof response).toBe('string');
    expect(response.length).toBeGreaterThan(0);
  });

  it('should maintain conversation context', async () => {
    const userId = 'test_user_2';

    // Send first message
    await agent.processMessage(userId, 'My name is John');

    // Send second message
    const response = await agent.processMessage(userId, 'What is my name?');

    expect(response).toBeDefined();
    expect(typeof response).toBe('string');

    // Check that history was saved
    const history = await memoryManager.getHistory(userId);
    expect(history.length).toBeGreaterThanOrEqual(4); // 2 user + 2 assistant messages
  });

  it('should handle long messages', async () => {
    const longMessage = 'a'.repeat(5000);
    const response = await agent.processMessage('test_user_3', longMessage);

    expect(response).toBeDefined();
    expect(typeof response).toBe('string');
  });

  it('should sanitize input', async () => {
    const dirtyInput = '  Hello   \n\n  World  \t  ';
    const response = await agent.processMessage('test_user_4', dirtyInput);

    expect(response).toBeDefined();

    // Check that sanitized version was saved
    const history = await memoryManager.getHistory('test_user_4');
    const savedMessage = history.find((m) => m.role === 'user');
    expect(savedMessage?.content).not.toContain('  ');
  });

  it('should get conversation statistics', async () => {
    const userId = 'test_user_5';
    await agent.processMessage(userId, 'Test message 1');
    await agent.processMessage(userId, 'Test message 2');

    const stats = await agent.getStats(userId);

    expect(stats).toBeDefined();
    expect(stats.messageCount).toBeGreaterThan(0);
    expect(stats.lastMessage).toBeDefined();
  });

  it('should clear conversation history', async () => {
    const userId = 'test_user_6';
    await agent.processMessage(userId, 'Test message');

    const clearedCount = await agent.clearHistory(userId);
    expect(clearedCount).toBeGreaterThan(0);

    const messages = await memoryManager.getHistory(userId);
    expect(messages).toHaveLength(0);
  });

  it('should handle errors gracefully', async () => {
    // This should not throw, even with empty input
    const response = await agent.processMessage('test_user_7', '');

    expect(response).toBeDefined();
    expect(typeof response).toBe('string');
  });
});
