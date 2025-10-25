#!/usr/bin/env bun

/**
 * Basic usage example
 * Shows how to use the WhatsApp agent programmatically
 */

import { connectDatabase, MemoryManager } from '../src/models/memory.js';
import { createWhatsAppAgent } from '../src/agents/whatsappAgent.js';
import { logger } from '../src/services/logger.js';

async function main() {
  try {
    logger.info('Initializing WhatsApp agent example...');

    // Connect to database
    const db = await connectDatabase();
    const memoryManager = new MemoryManager(db);

    // Create agent
    const agent = createWhatsAppAgent(memoryManager);

    // Test user ID
    const userId = 'example_user_123';

    // Send some messages
    console.log('\n📤 Sending message 1...');
    const response1 = await agent.processMessage(userId, '¡Hola! ¿Cómo estás?');
    console.log('🤖 Response:', response1);

    console.log('\n📤 Sending message 2...');
    const response2 = await agent.processMessage(userId, 'Me llamo Juan, ¿y tú?');
    console.log('🤖 Response:', response2);

    console.log('\n📤 Sending message 3...');
    const response3 = await agent.processMessage(userId, '¿Recuerdas mi nombre?');
    console.log('🤖 Response:', response3);

    // Get conversation statistics
    console.log('\n📊 Conversation statistics:');
    const stats = await agent.getStats(userId);
    console.log(stats);

    // Get conversation history
    console.log('\n💬 Conversation history:');
    const history = await memoryManager.getHistory(userId);
    history.forEach((msg, idx) => {
      console.log(`${idx + 1}. [${msg.role}] ${msg.content}`);
    });

    // Optional: Clear history
    // console.log('\n🧹 Clearing history...');
    // await agent.clearHistory(userId);

    logger.info('Example completed successfully');
  } catch (error) {
    logger.error({ err: error }, 'Example failed');
    process.exit(1);
  }
}

main();
