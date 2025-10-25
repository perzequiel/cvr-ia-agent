/**
 * LLM Client wrapper
 * Supports multiple providers: OpenAI, Anthropic, Mock
 */

import { ChatOpenAI } from '@langchain/openai';
import { ChatAnthropic } from '@langchain/anthropic';
import { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { config } from '../config.js';
import { logger } from './logger.js';

/**
 * Mock LLM for testing without API calls
 */
class MockChatModel extends BaseChatModel {
  _llmType(): string {
    return 'mock';
  }

  async _generate(messages: any[]): Promise<any> {
    const lastMessage = messages[messages.length - 1];
    return {
      generations: [
        {
          text: `Mock response to: ${lastMessage.content}`,
          message: {
            content: `Mock response to: ${lastMessage.content}`,
            role: 'assistant',
          },
        },
      ],
    };
  }

  _combineLLMOutput(): any {
    return {};
  }
}

/**
 * Create LLM client based on configuration
 */
export function createLLMClient(): BaseChatModel {
  const { provider, apiKey, model, temperature, maxTokens, timeout } = config.llm;

  logger.info({ provider, model }, 'Initializing LLM client');

  switch (provider) {
    case 'openai':
      return new ChatOpenAI({
        apiKey,
        model,
        temperature,
        maxTokens,
        timeout,
        streaming: false,
      });

    case 'anthropic':
      return new ChatAnthropic({
        apiKey,
        model,
        temperature,
        maxTokens,
        timeout,
        streaming: false,
      });

    case 'mock':
      logger.warn('Using mock LLM client - for testing only');
      return new MockChatModel({});

    default:
      throw new Error(`Unsupported LLM provider: ${provider}`);
  }
}

/**
 * Sanitize user input before sending to LLM
 */
export function sanitizeInput(text: string): string {
  // Remove excessive whitespace
  let sanitized = text.trim().replace(/\s+/g, ' ');

  // Limit length to prevent token overflow
  const maxLength = 4000;
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength) + '...';
    logger.warn({ originalLength: text.length }, 'Input truncated due to length');
  }

  // Remove control characters
  sanitized = sanitized.replace(/[\x00-\x1F\x7F-\x9F]/g, '');

  return sanitized;
}

/**
 * Singleton instance
 */
export const llmClient = createLLMClient();
