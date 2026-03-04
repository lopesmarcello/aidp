// OpenAI provider — stub (implemented in US-004)
import { AIProvider, AIMessage, AIResponse, AICompletionOptions } from './provider.js';
import { AidpConfig } from '../config/defaults.js';

export class OpenAIProvider implements AIProvider {
  name = 'openai';
  constructor(private config: AidpConfig) {}

  async isAvailable(): Promise<boolean> {
    return !!process.env['OPENAI_API_KEY'];
  }

  async complete(_messages: AIMessage[], _options?: AICompletionOptions): Promise<AIResponse> {
    throw new Error('OpenAIProvider not yet implemented');
  }
}
