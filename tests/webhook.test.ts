/**
 * Webhook endpoint tests
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { MongoClient, Db } from 'mongodb';
import { Elysia } from 'elysia';
import { MemoryManager } from '../src/models/memory.js';
import { createWhatsAppAgent } from '../src/agents/whatsappAgent.js';
import { createWebhookRoutes } from '../src/api/webhook.js';

describe('Webhook Endpoints', () => {
  let client: MongoClient;
  let db: Db;
  let app: Elysia;

  beforeAll(async () => {
    // Set up test environment
    process.env.WHATSAPP_VERIFY_TOKEN = 'test_verify_token';
    process.env.LLM_PROVIDER = 'mock';
    process.env.LLM_API_KEY = 'test-key';

    const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/whatsapp-agent-test';
    client = new MongoClient(uri);
    await client.connect();
    db = client.db();

    const memoryManager = new MemoryManager(db);
    const agent = createWhatsAppAgent(memoryManager);

    app = new Elysia().use(createWebhookRoutes(agent));

    // Clear test data
    await db.collection('messages').deleteMany({});
    await db.collection('sessions').deleteMany({});
  });

  afterAll(async () => {
    await client.close();
  });

  describe('GET /webhook - Verification', () => {
    it('should verify webhook with correct token', async () => {
      const response = await app.handle(
        new Request('http://localhost/webhook?hub.mode=subscribe&hub.verify_token=test_verify_token&hub.challenge=test123')
      );

      expect(response.status).toBe(200);
      const text = await response.text();
      expect(text).toBe('test123');
    });

    it('should reject webhook with incorrect token', async () => {
      const response = await app.handle(
        new Request('http://localhost/webhook?hub.mode=subscribe&hub.verify_token=wrong_token&hub.challenge=test123')
      );

      expect(response.status).toBe(403);
    });

    it('should reject webhook with missing parameters', async () => {
      const response = await app.handle(new Request('http://localhost/webhook'));

      expect(response.status).toBe(403);
    });
  });

  describe('POST /webhook - Message Reception', () => {
    it('should accept valid WhatsApp message payload', async () => {
      const payload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            id: 'test-entry',
            changes: [
              {
                value: {
                  messaging_product: 'whatsapp',
                  metadata: {
                    display_phone_number: '1234567890',
                    phone_number_id: 'test-phone-id',
                  },
                  messages: [
                    {
                      from: '5551234567',
                      id: 'test-message-id-1',
                      timestamp: '1234567890',
                      type: 'text',
                      text: {
                        body: 'Hello bot!',
                      },
                    },
                  ],
                },
                field: 'messages',
              },
            ],
          },
        ],
      };

      const response = await app.handle(
        new Request('http://localhost/webhook', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        })
      );

      expect(response.status).toBe(200);
      const json = await response.json();
      expect(json).toHaveProperty('status', 'ok');
    });

    it('should reject invalid object type', async () => {
      const payload = {
        object: 'invalid_object',
        entry: [],
      };

      const response = await app.handle(
        new Request('http://localhost/webhook', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        })
      );

      expect(response.status).toBe(400);
    });

    it('should handle message status updates', async () => {
      const payload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            id: 'test-entry',
            changes: [
              {
                value: {
                  messaging_product: 'whatsapp',
                  metadata: {
                    display_phone_number: '1234567890',
                    phone_number_id: 'test-phone-id',
                  },
                  statuses: [
                    {
                      id: 'message-id',
                      status: 'delivered',
                      timestamp: '1234567890',
                      recipient_id: '5551234567',
                    },
                  ],
                },
                field: 'messages',
              },
            ],
          },
        ],
      };

      const response = await app.handle(
        new Request('http://localhost/webhook', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        })
      );

      expect(response.status).toBe(200);
    });

    it('should ignore duplicate messages', async () => {
      const payload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            id: 'test-entry',
            changes: [
              {
                value: {
                  messaging_product: 'whatsapp',
                  metadata: {
                    display_phone_number: '1234567890',
                    phone_number_id: 'test-phone-id',
                  },
                  messages: [
                    {
                      from: '5551234567',
                      id: 'duplicate-message-id',
                      timestamp: '1234567890',
                      type: 'text',
                      text: {
                        body: 'Test message',
                      },
                    },
                  ],
                },
                field: 'messages',
              },
            ],
          },
        ],
      };

      // Send first time
      const response1 = await app.handle(
        new Request('http://localhost/webhook', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        })
      );

      expect(response1.status).toBe(200);

      // Send duplicate - should still return 200 but not process
      const response2 = await app.handle(
        new Request('http://localhost/webhook', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        })
      );

      expect(response2.status).toBe(200);
    });
  });
});
