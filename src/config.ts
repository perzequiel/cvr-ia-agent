/**
 * Application configuration
 * Loads and validates environment variables
 */

import { z } from 'zod';

const configSchema = z.object({
  // Server
  port: z.coerce.number().default(3000),
  nodeEnv: z.enum(['development', 'production', 'test']).default('development'),

  // WhatsApp API (Twilio)
  whatsapp: z.object({
    provider: z.enum(['twilio', 'meta']).default('twilio'),
    // Twilio credentials
    accountSid: z.string().min(1, 'TWILIO_ACCOUNT_SID is required'),
    authToken: z.string().min(1, 'TWILIO_AUTH_TOKEN is required'),
    phoneNumber: z.string().min(1, 'TWILIO_PHONE_NUMBER is required (format: whatsapp:+1234567890)'),
    // Meta credentials (optional, for backward compatibility)
    metaToken: z.string().optional(),
    metaVerifyToken: z.string().optional(),
    metaPhoneNumberId: z.string().optional(),
    metaApiUrl: z.string().url().default('https://graph.facebook.com/v21.0'),
  }),

  // MongoDB
  mongo: z.object({
    uri: z.string().url().default('mongodb://localhost:27017/whatsapp-agent'),
  }),

  // LLM Configuration
  llm: z.object({
    provider: z.enum(['openai', 'anthropic', 'mock']).default('openai'),
    apiKey: z.string().min(1, 'LLM_API_KEY is required'),
    model: z.string().default('gpt-4o-mini'),
    temperature: z.coerce.number().min(0).max(2).default(0.7),
    maxTokens: z.coerce.number().positive().default(500),
    timeout: z.coerce.number().positive().default(10000),
  }),

  // Logging
  logging: z.object({
    level: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  }),

  // Rate Limiting
  rateLimit: z.object({
    maxRequests: z.coerce.number().positive().default(10),
    windowMs: z.coerce.number().positive().default(60000),
  }),
});

export type Config = z.infer<typeof configSchema>;

/**
 * Load and validate configuration from environment variables
 */
export function loadConfig(): Config {
  try {
    const config = configSchema.parse({
      port: process.env.PORT,
      nodeEnv: process.env.NODE_ENV,
      whatsapp: {
        provider: process.env.WHATSAPP_PROVIDER || 'twilio',
        // Twilio
        accountSid: process.env.TWILIO_ACCOUNT_SID,
        authToken: process.env.TWILIO_AUTH_TOKEN,
        phoneNumber: process.env.TWILIO_PHONE_NUMBER,
        // Meta (backward compatibility)
        metaToken: process.env.WHATSAPP_TOKEN,
        metaVerifyToken: process.env.WHATSAPP_VERIFY_TOKEN,
        metaPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
        metaApiUrl: process.env.WHATSAPP_API_URL,
      },
      mongo: {
        uri: process.env.MONGO_URI,
      },
      llm: {
        provider: process.env.LLM_PROVIDER,
        apiKey: process.env.LLM_API_KEY,
        model: process.env.LLM_MODEL,
        temperature: process.env.LLM_TEMPERATURE,
        maxTokens: process.env.LLM_MAX_TOKENS,
        timeout: process.env.LLM_TIMEOUT,
      },
      logging: {
        level: process.env.LOG_LEVEL,
      },
      rateLimit: {
        maxRequests: process.env.RATE_LIMIT_MAX_REQUESTS,
        windowMs: process.env.RATE_LIMIT_WINDOW_MS,
      },
    });

    return config;
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Configuration validation failed:');
      error.errors.forEach((err) => {
        console.error(`  - ${err.path.join('.')}: ${err.message}`);
      });
    }
    throw new Error('Failed to load configuration');
  }
}

export const config = loadConfig();
