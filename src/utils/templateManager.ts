/**
 * WhatsApp Template Manager
 * Manages pre-approved message templates for WhatsApp Business
 */

import { logger } from '../services/logger.js';

export interface TemplateComponent {
  type: 'header' | 'body' | 'footer' | 'button';
  parameters: Array<{
    type: 'text' | 'currency' | 'date_time' | 'image' | 'document' | 'video';
    text?: string;
    currency?: {
      fallback_value: string;
      code: string;
      amount_1000: number;
    };
    date_time?: {
      fallback_value: string;
    };
  }>;
}

export interface Template {
  name: string;
  language: string;
  components?: TemplateComponent[];
}

/**
 * Template Manager for WhatsApp Business templates
 */
export class TemplateManager {
  private templates: Map<string, Template>;

  constructor() {
    this.templates = new Map();
    this.loadDefaultTemplates();
  }

  /**
   * Load default templates
   */
  private loadDefaultTemplates(): void {
    // Example: Welcome template
    this.registerTemplate({
      name: 'welcome_message',
      language: 'es',
      components: [
        {
          type: 'body',
          parameters: [
            {
              type: 'text',
              text: '', // Will be filled dynamically
            },
          ],
        },
      ],
    });

    // Example: Order confirmation template
    this.registerTemplate({
      name: 'order_confirmation',
      language: 'es',
      components: [
        {
          type: 'body',
          parameters: [
            {
              type: 'text',
              text: '', // Order ID
            },
            {
              type: 'text',
              text: '', // Order total
            },
          ],
        },
      ],
    });

    logger.info({ count: this.templates.size }, 'Default templates loaded');
  }

  /**
   * Register a new template
   */
  registerTemplate(template: Template): void {
    this.templates.set(template.name, template);
    logger.debug({ templateName: template.name }, 'Template registered');
  }

  /**
   * Get a template by name
   */
  getTemplate(name: string): Template | undefined {
    return this.templates.get(name);
  }

  /**
   * Build template with dynamic parameters
   */
  buildTemplate(name: string, parameters: string[]): Template | null {
    const template = this.templates.get(name);
    if (!template) {
      logger.warn({ templateName: name }, 'Template not found');
      return null;
    }

    // Clone template to avoid modifying the original
    const builtTemplate: Template = {
      name: template.name,
      language: template.language,
      components: template.components?.map((component) => ({
        ...component,
        parameters: component.parameters.map((param, index) => ({
          ...param,
          text: parameters[index] || param.text,
        })),
      })),
    };

    return builtTemplate;
  }

  /**
   * List all available templates
   */
  listTemplates(): string[] {
    return Array.from(this.templates.keys());
  }

  /**
   * Check if template exists
   */
  hasTemplate(name: string): boolean {
    return this.templates.has(name);
  }

  /**
   * Remove a template
   */
  removeTemplate(name: string): boolean {
    const deleted = this.templates.delete(name);
    if (deleted) {
      logger.info({ templateName: name }, 'Template removed');
    }
    return deleted;
  }

  /**
   * Get template statistics
   */
  getStats(): { totalTemplates: number; templateNames: string[] } {
    return {
      totalTemplates: this.templates.size,
      templateNames: Array.from(this.templates.keys()),
    };
  }
}

/**
 * Singleton instance
 */
export const templateManager = new TemplateManager();
