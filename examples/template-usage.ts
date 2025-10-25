#!/usr/bin/env bun

/**
 * Template usage example
 * Shows how to use WhatsApp Business templates
 */

import { whatsappClient } from '../src/services/whatsappClient.js';
import { templateManager } from '../src/utils/templateManager.js';
import { logger } from '../src/services/logger.js';

async function main() {
  try {
    logger.info('Template usage example...');

    // Register a custom template
    templateManager.registerTemplate({
      name: 'custom_greeting',
      language: 'es',
      components: [
        {
          type: 'body',
          parameters: [
            {
              type: 'text',
              text: '', // Customer name
            },
          ],
        },
      ],
    });

    // Build template with parameters
    const template = templateManager.buildTemplate('custom_greeting', ['Juan Pérez']);

    if (template) {
      logger.info('Template built successfully');
      console.log(JSON.stringify(template, null, 2));

      // Send template message (uncomment to actually send)
      // Note: You need to have the template approved in Meta Business Manager
      /*
      const recipientPhone = '5551234567'; // Replace with actual number
      await whatsappClient.sendTemplateMessage(
        recipientPhone,
        template.name,
        template.language,
        template.components
      );
      logger.info('Template message sent successfully');
      */
    }

    // List all available templates
    console.log('\nAvailable templates:');
    const templates = templateManager.listTemplates();
    templates.forEach((name) => console.log(`- ${name}`));

    // Get template stats
    console.log('\nTemplate statistics:');
    const stats = templateManager.getStats();
    console.log(stats);
  } catch (error) {
    logger.error({ err: error }, 'Template example failed');
    process.exit(1);
  }
}

main();
