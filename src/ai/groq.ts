// Groq provider — stub (implemented in US-002)
import { AIProvider, AIMessage, AIResponse, AICompletionOptions } from './provider.js';
import { AidpConfig } from '../config/defaults.js';

export class GroqProvider implements AIProvider {
  name = 'groq';
  constructor(private config: AidpConfig) {}

  async isAvailable(): Promise<boolean> {
    return !!process.env['GROQ_API_KEY'];
  }

  async complete(_messages: AIMessage[], _options?: AICompletionOptions): Promise<AIResponse> {
    throw new Error('GroqProvider not yet implemented');
  }
}
