#!/usr/bin/env bun

/**
 * Twilio message sending example
 * Shows how to send messages programmatically via Twilio
 */

import { whatsappClient } from '../src/services/whatsappClient.js';
import { logger } from '../src/services/logger.js';

async function main() {
  try {
    logger.info('Twilio message sending example...');

    // Recipient phone number (must be in whatsapp:+[country_code][number] format)
    const recipientPhone = 'whatsapp:+15551234567'; // Replace with actual number

    console.log(`\n📤 Sending text message to ${recipientPhone}...`);

    // Send a simple text message
    const messageSid = await whatsappClient.sendTextMessage(
      recipientPhone,
      '¡Hola! Este es un mensaje de prueba desde el agente conversacional. 🤖'
    );

    console.log(`✅ Message sent successfully!`);
    console.log(`Message SID: ${messageSid}`);

    // Wait a bit and check message status
    console.log(`\n⏳ Checking message status...`);
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const status = await whatsappClient.getMessageStatus(messageSid);
    console.log(`📊 Message status: ${status}`);

    // Example: Send message with media
    console.log(`\n📤 Sending media message...`);
    const mediaMessageSid = await whatsappClient.sendMediaMessage(
      recipientPhone,
      'Aquí hay una imagen de ejemplo',
      'https://picsum.photos/400/300' // Example image URL
    );

    console.log(`✅ Media message sent!`);
    console.log(`Message SID: ${mediaMessageSid}`);

    console.log('\n✨ Example completed successfully!');
    console.log('\n💡 Tips:');
    console.log('   - Recipient must have joined your Twilio sandbox');
    console.log('   - Or use a WhatsApp Business approved number');
    console.log('   - Check Twilio Console for message logs');
  } catch (error) {
    logger.error({ err: error }, 'Example failed');
    console.error('\n❌ Error:', error instanceof Error ? error.message : error);
    console.log('\n🔍 Troubleshooting:');
    console.log('   1. Verify TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in .env');
    console.log('   2. Ensure TWILIO_PHONE_NUMBER is correct (format: whatsapp:+1234567890)');
    console.log('   3. Check that recipient is in sandbox or number is approved');
    console.log('   4. View Twilio Console logs: https://console.twilio.com');
    process.exit(1);
  }
}

main();
