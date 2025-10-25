/**
 * WhatsApp Webhook endpoints (Twilio)
 * Handles message reception from Twilio
 */

import { Elysia, t } from 'elysia';
import { logger, logPerformance } from '../services/logger.js';
import { whatsappClient } from '../services/whatsappClient.js';
import { rateLimiter } from '../utils/rateLimiter.js';
import { messageDeduplicator } from '../utils/dedupe.js';
import type { WhatsAppAgent } from '../agents/whatsappAgent.js';

/**
 * Twilio webhook payload (sent as form data)
 */
interface TwilioWebhookPayload {
  MessageSid: string;
  AccountSid: string;
  MessagingServiceSid?: string;
  From: string; // whatsapp:+1234567890
  To: string; // whatsapp:+0987654321
  Body: string;
  NumMedia?: string;
  MediaUrl0?: string;
  MediaContentType0?: string;
  ProfileName?: string;
  WaId?: string; // WhatsApp ID without whatsapp: prefix
  SmsStatus?: string;
  NumSegments?: string;
  [key: string]: string | undefined;
}

/**
 * Create webhook routes for Twilio
 */
export function createWebhookRoutes(agent: WhatsAppAgent) {
  return new Elysia({ prefix: '/webhook' })
    /**
     * GET /webhook - Not used by Twilio, but kept for health check
     */
    .get('/', async () => {
      return {
        status: 'ok',
        provider: 'twilio',
        message: 'Webhook is ready to receive messages',
      };
    })

    /**
     * POST /webhook - Receive messages from Twilio
     * Twilio sends data as application/x-www-form-urlencoded
     */
    .post(
      '/',
      async ({ body, headers, set }) => {
        const startTime = Date.now();

        try {
          // Parse form data (Elysia automatically parses it, but Twilio sends as form)
          const payload = body as unknown as TwilioWebhookPayload;

          logger.info(
            {
              MessageSid: payload.MessageSid,
              From: payload.From,
              ProfileName: payload.ProfileName,
            },
            'Twilio webhook received'
          );

          // Optional: Validate Twilio signature for security
          /*
          const signature = headers['x-twilio-signature'];
          if (signature) {
            const url = `${headers['x-forwarded-proto'] || 'https'}://${headers.host}/webhook`;
            const isValid = whatsappClient.constructor.validateSignature(
              signature as string,
              url,
              payload as any
            );
            if (!isValid) {
              logger.warn('Invalid Twilio signature');
              set.status = 403;
              return '<?xml version="1.0" encoding="UTF-8"?><Response></Response>';
            }
          }
          */

          // Process message asynchronously
          processMessageAsync(payload, agent).catch((error) => {
            logger.error({ err: error, MessageSid: payload.MessageSid }, 'Error processing message');
          });

          const duration = Date.now() - startTime;
          logPerformance('webhook.receive', duration);

          // Twilio expects TwiML response or empty 200 OK
          set.headers['content-type'] = 'text/xml';
          return '<?xml version="1.0" encoding="UTF-8"?><Response></Response>';
        } catch (error) {
          logger.error({ err: error }, 'Webhook processing error');
          set.status = 500;
          set.headers['content-type'] = 'text/xml';
          return '<?xml version="1.0" encoding="UTF-8"?><Response></Response>';
        }
      },
      {
        // Accept both JSON and form data
        type: 'application/x-www-form-urlencoded',
        body: t.Any(),
      }
    )

    /**
     * POST /webhook/status - Status callback (optional)
     * Receives message delivery status updates from Twilio
     */
    .post(
      '/status',
      async ({ body }) => {
        const payload = body as unknown as TwilioWebhookPayload;

        logger.info(
          {
            MessageSid: payload.MessageSid,
            SmsStatus: payload.SmsStatus,
          },
          'Message status update received'
        );

        // You can store status updates in DB here if needed

        return '<?xml version="1.0" encoding="UTF-8"?><Response></Response>';
      },
      {
        type: 'application/x-www-form-urlencoded',
        body: t.Any(),
      }
    );
}

/**
 * Process message asynchronously
 */
async function processMessageAsync(payload: TwilioWebhookPayload, agent: WhatsAppAgent): Promise<void> {
  const startTime = Date.now();

  try {
    const { MessageSid, From, Body, NumMedia, ProfileName } = payload;

    // Extract phone number (remove whatsapp: prefix)
    const userId = From.replace('whatsapp:', '');

    logger.info(
      {
        MessageSid,
        userId,
        ProfileName,
        hasMedia: NumMedia && parseInt(NumMedia) > 0,
      },
      'Processing incoming message'
    );

    // Check for duplicate messages
    if (messageDeduplicator.isDuplicate(MessageSid)) {
      logger.warn({ MessageSid }, 'Duplicate message, skipping');
      return;
    }

    // Check rate limiting
    if (!rateLimiter.isAllowed(userId)) {
      logger.warn({ userId }, 'Rate limit exceeded');
      await whatsappClient.sendTextMessage(
        From,
        'Has enviado demasiados mensajes. Por favor, espera un momento antes de intentar de nuevo.'
      );
      return;
    }

    // Handle media messages
    if (NumMedia && parseInt(NumMedia) > 0) {
      logger.info({ MessageSid, NumMedia }, 'Media message received');
      await whatsappClient.sendTextMessage(
        From,
        'Por el momento solo puedo procesar mensajes de texto. Las imágenes y archivos no están soportados aún.'
      );
      return;
    }

    // Handle empty or missing body
    if (!Body || Body.trim() === '') {
      logger.info({ MessageSid }, 'Empty message body, skipping');
      return;
    }

    // Process message with agent
    const response = await agent.processMessage(userId, Body);

    // Send response
    await whatsappClient.sendTextMessage(From, response);

    const duration = Date.now() - startTime;
    logPerformance('message.complete', duration, {
      MessageSid,
      userId,
      inputLength: Body.length,
      outputLength: response.length,
    });
  } catch (error) {
    logger.error(
      {
        err: error,
        MessageSid: payload.MessageSid,
        From: payload.From,
        duration: Date.now() - startTime,
      },
      'Failed to process message'
    );

    // Try to send error message to user
    try {
      await whatsappClient.sendTextMessage(
        payload.From,
        'Lo siento, ocurrió un error al procesar tu mensaje. Por favor, intenta de nuevo más tarde.'
      );
    } catch (sendError) {
      logger.error({ err: sendError }, 'Failed to send error message');
    }
  }
}
