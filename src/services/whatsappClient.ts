/**
 * WhatsApp Client (Twilio)
 * Handles sending messages via Twilio API for WhatsApp
 */

import { config } from '../config.js';
import { logger, logError } from './logger.js';

export interface TwilioMessageResponse {
  sid: string;
  status: string;
  to: string;
  from: string;
  body: string;
  date_created: string;
  date_updated: string;
  error_code?: number;
  error_message?: string;
}

export interface TwilioError {
  status: number;
  message: string;
  code: number;
  more_info: string;
}

/**
 * WhatsApp Client for Twilio
 */
export class WhatsAppClient {
  private readonly accountSid: string;
  private readonly authToken: string;
  private readonly fromNumber: string;
  private readonly baseUrl: string;

  constructor() {
    this.accountSid = config.whatsapp.accountSid;
    this.authToken = config.whatsapp.authToken;
    this.fromNumber = config.whatsapp.phoneNumber;
    this.baseUrl = `https://api.twilio.com/2010-04-01/Accounts/${this.accountSid}`;
  }

  /**
   * Send a text message to a WhatsApp user
   */
  async sendTextMessage(to: string, text: string): Promise<string> {
    const startTime = Date.now();

    try {
      // Ensure 'to' number has whatsapp: prefix
      const formattedTo = to.startsWith('whatsapp:') ? to : `whatsapp:${to}`;

      // Prepare form data
      const formData = new URLSearchParams();
      formData.append('To', formattedTo);
      formData.append('From', this.fromNumber);
      formData.append('Body', text);

      const response = await this.sendRequest('/Messages.json', formData);
      const duration = Date.now() - startTime;

      logger.info(
        {
          to: formattedTo,
          messageId: response.sid,
          status: response.status,
          duration,
        },
        'Twilio WhatsApp message sent successfully'
      );

      return response.sid;
    } catch (error) {
      logError(error as Error, { to, duration: Date.now() - startTime });
      throw error;
    }
  }

  /**
   * Send a message with media (image, document, etc.)
   */
  async sendMediaMessage(to: string, text: string, mediaUrl: string): Promise<string> {
    const startTime = Date.now();

    try {
      const formattedTo = to.startsWith('whatsapp:') ? to : `whatsapp:${to}`;

      const formData = new URLSearchParams();
      formData.append('To', formattedTo);
      formData.append('From', this.fromNumber);
      formData.append('Body', text);
      formData.append('MediaUrl', mediaUrl);

      const response = await this.sendRequest('/Messages.json', formData);
      const duration = Date.now() - startTime;

      logger.info(
        {
          to: formattedTo,
          messageId: response.sid,
          mediaUrl,
          duration,
        },
        'Twilio WhatsApp media message sent'
      );

      return response.sid;
    } catch (error) {
      logError(error as Error, { to, mediaUrl, duration: Date.now() - startTime });
      throw error;
    }
  }

  /**
   * Get message status
   */
  async getMessageStatus(messageSid: string): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/Messages/${messageSid}.json`, {
        method: 'GET',
        headers: {
          Authorization: `Basic ${this.getAuthHeader()}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get message status: ${response.statusText}`);
      }

      const data = (await response.json()) as TwilioMessageResponse;
      return data.status;
    } catch (error) {
      logError(error as Error, { messageSid });
      throw error;
    }
  }

  /**
   * Send request to Twilio API
   */
  private async sendRequest(endpoint: string, formData: URLSearchParams): Promise<TwilioMessageResponse> {
    const url = `${this.baseUrl}${endpoint}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${this.getAuthHeader()}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    });

    const data = await response.json();

    if (!response.ok) {
      const error = data as TwilioError;
      throw new Error(`Twilio API error: ${error.message} (${error.code})`);
    }

    return data as TwilioMessageResponse;
  }

  /**
   * Get Basic Auth header
   */
  private getAuthHeader(): string {
    const credentials = `${this.accountSid}:${this.authToken}`;
    return Buffer.from(credentials).toString('base64');
  }

  /**
   * Format phone number for WhatsApp
   * Ensures it has whatsapp: prefix and correct format
   */
  static formatPhoneNumber(phone: string): string {
    // Remove any existing whatsapp: prefix
    let cleaned = phone.replace('whatsapp:', '');

    // Remove any non-digit characters except +
    cleaned = cleaned.replace(/[^\d+]/g, '');

    // Ensure it starts with +
    if (!cleaned.startsWith('+')) {
      cleaned = '+' + cleaned;
    }

    return `whatsapp:${cleaned}`;
  }

  /**
   * Validate Twilio webhook signature (for security)
   * @param signature - X-Twilio-Signature header
   * @param url - Full webhook URL
   * @param params - POST parameters
   */
  static validateSignature(signature: string, url: string, params: Record<string, string>): boolean {
    const crypto = require('crypto');

    // Sort parameters alphabetically and concatenate
    const sortedParams = Object.keys(params)
      .sort()
      .map((key) => `${key}${params[key]}`)
      .join('');

    const data = url + sortedParams;

    // Create HMAC-SHA1 signature
    const expectedSignature = crypto
      .createHmac('sha1', config.whatsapp.authToken)
      .update(Buffer.from(data, 'utf-8'))
      .digest('base64');

    return signature === expectedSignature;
  }
}

/**
 * Singleton instance
 */
export const whatsappClient = new WhatsAppClient();
