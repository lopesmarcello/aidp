// Ollama provider — stub (implemented in US-002)
import { AIProvider, AIMessage, AIResponse, AICompletionOptions } from './provider.js';
import { AidpConfig } from '../config/defaults.js';

export class OllamaProvider implements AIProvider {
  name = 'ollama';
  constructor(private config: AidpConfig) {}

  async isAvailable(): Promise<boolean> {
    try {
      const base = this.config.ai.providers?.['ollama']?.base_url ?? 'http://localhost:11434';
      const res = await fetch(`${base}/api/tags`);
      return res.ok;
    } catch {
      return false;
    }
  }

  async complete(_messages: AIMessage[], _options?: AICompletionOptions): Promise<AIResponse> {
    throw new Error('OllamaProvider not yet implemented');
  }
}
