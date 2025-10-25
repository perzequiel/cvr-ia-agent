/**
 * WhatsApp Conversational Agent
 * Uses LangChain with persistent memory to handle conversations
 */

import { ChatPromptTemplate, MessagesPlaceholder } from '@langchain/core/prompts';
import { RunnableSequence } from '@langchain/core/runnables';
import { HumanMessage, AIMessage, SystemMessage } from '@langchain/core/messages';
import { llmClient, sanitizeInput } from '../services/llmClient.js';
import { MemoryManager } from '../models/memory.js';
import { logger, logPerformance } from '../services/logger.js';

/**
 * System prompt for the WhatsApp agent
 */
const SYSTEM_PROMPT = `Eres un asistente virtual inteligente y servicial que responde a través de WhatsApp.

Características de tu personalidad:
- Amable, profesional y conciso
- Respondes en español por defecto, pero puedes comunicarte en el idioma del usuario
- Das respuestas claras y directas
- Si no sabes algo, lo admites honestamente
- Mantienes el contexto de la conversación

Limitaciones:
- Tus respuestas deben ser breves (máximo 500 caracteres) para WhatsApp
- No puedes enviar imágenes, solo texto
- No tienes acceso a internet en tiempo real

Recuerda: Eres un asistente útil y cada interacción debe agregar valor al usuario.`;

/**
 * WhatsApp Agent class
 */
export class WhatsAppAgent {
  private memoryManager: MemoryManager;
  private chain: RunnableSequence;

  constructor(memoryManager: MemoryManager) {
    this.memoryManager = memoryManager;
    this.chain = this.createChain();
  }

  /**
   * Create the LangChain processing chain
   */
  private createChain(): RunnableSequence {
    const prompt = ChatPromptTemplate.fromMessages([
      ['system', SYSTEM_PROMPT],
      new MessagesPlaceholder('history'),
      ['human', '{input}'],
    ]);

    return RunnableSequence.from([
      {
        input: (input: { input: string; history: any[] }) => input.input,
        history: (input: { input: string; history: any[] }) => input.history,
      },
      prompt,
      llmClient,
    ]);
  }

  /**
   * Process a user message and generate a response
   */
  async processMessage(userId: string, userMessage: string): Promise<string> {
    const startTime = Date.now();

    try {
      // Sanitize input
      const sanitized = sanitizeInput(userMessage);

      // Get conversation history
      const history = await this.loadHistory(userId);

      // Generate response
      const response = await this.chain.invoke({
        input: sanitized,
        history,
      });

      const responseText = typeof response.content === 'string' ? response.content : String(response.content);

      // Save both messages to memory
      await this.saveToMemory(userId, sanitized, responseText);

      // Log performance
      const duration = Date.now() - startTime;
      logPerformance('agent.processMessage', duration, {
        userId,
        inputLength: sanitized.length,
        outputLength: responseText.length,
      });

      return responseText;
    } catch (error) {
      logger.error(
        {
          err: error,
          userId,
          duration: Date.now() - startTime,
        },
        'Error processing message'
      );

      // Return a friendly error message
      return 'Lo siento, tuve un problema procesando tu mensaje. Por favor, intenta de nuevo.';
    }
  }

  /**
   * Load conversation history from memory
   */
  private async loadHistory(userId: string, limit: number = 10): Promise<any[]> {
    try {
      const messages = await this.memoryManager.getHistory(userId, limit);

      return messages.map((msg) => {
        if (msg.role === 'user') {
          return new HumanMessage(msg.content);
        } else if (msg.role === 'assistant') {
          return new AIMessage(msg.content);
        } else {
          return new SystemMessage(msg.content);
        }
      });
    } catch (error) {
      logger.error({ err: error, userId }, 'Error loading history');
      return [];
    }
  }

  /**
   * Save messages to persistent memory
   */
  private async saveToMemory(userId: string, userMessage: string, assistantMessage: string): Promise<void> {
    try {
      await Promise.all([
        this.memoryManager.saveMessage(userId, 'user', userMessage),
        this.memoryManager.saveMessage(userId, 'assistant', assistantMessage),
      ]);
    } catch (error) {
      logger.error({ err: error, userId }, 'Error saving to memory');
    }
  }

  /**
   * Clear conversation history for a user
   */
  async clearHistory(userId: string): Promise<number> {
    try {
      const count = await this.memoryManager.clearHistory(userId);
      logger.info({ userId, messagesCleared: count }, 'Conversation history cleared');
      return count;
    } catch (error) {
      logger.error({ err: error, userId }, 'Error clearing history');
      return 0;
    }
  }

  /**
   * Get conversation statistics
   */
  async getStats(userId: string): Promise<{
    messageCount: number;
    lastMessage?: Date;
  }> {
    try {
      const session = await this.memoryManager.getSession(userId);
      const messageCount = await this.memoryManager.getMessageCount(userId);

      return {
        messageCount,
        lastMessage: session?.lastMessageAt,
      };
    } catch (error) {
      logger.error({ err: error, userId }, 'Error getting stats');
      return { messageCount: 0 };
    }
  }
}

/**
 * Create WhatsApp agent instance
 */
export function createWhatsAppAgent(memoryManager: MemoryManager): WhatsAppAgent {
  return new WhatsAppAgent(memoryManager);
}
