// Anthropic Claude provider — stub (implemented in US-003)
import { AIProvider, AIMessage, AIResponse, AICompletionOptions } from './provider.js';
import { AidpConfig } from '../config/defaults.js';

export class AnthropicProvider implements AIProvider {
  name = 'anthropic';
  constructor(private config: AidpConfig) {}

  async isAvailable(): Promise<boolean> {
    return !!process.env['ANTHROPIC_API_KEY'];
  }

  async complete(_messages: AIMessage[], _options?: AICompletionOptions): Promise<AIResponse> {
    throw new Error('AnthropicProvider not yet implemented');
  }
}
