// Ollama provider implementation (uses fetch, no SDK)
import type { AIProvider, AIMessage, AIResponse, AICompletionOptions } from './provider.js';
import type { AidpConfig } from '../config/defaults.js';

interface OllamaChatResponse {
  model: string;
  message: { role: string; content: string };
  done: boolean;
  prompt_eval_count?: number;
  eval_count?: number;
}

export class OllamaProvider implements AIProvider {
  name = 'ollama';

  constructor(private config: AidpConfig) {}

  private get baseUrl(): string {
    return this.config.ai.providers?.['ollama']?.base_url ?? 'http://localhost:11434';
  }

  async isAvailable(): Promise<boolean> {
    try {
      const res = await fetch(`${this.baseUrl}/api/tags`);
      return res.ok;
    } catch {
      return false;
    }
  }

  async complete(messages: AIMessage[], options?: AICompletionOptions): Promise<AIResponse> {
    const model = this.config.ai.providers?.['ollama']?.model ?? this.config.ai.model ?? 'llama3.1';

    const res = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        stream: false,
        options: {
          temperature: options?.temperature ?? 0.7,
          num_predict: options?.maxTokens ?? 2048,
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`Ollama error: ${res.status} ${res.statusText}`);
    }

    const data = await res.json() as OllamaChatResponse;
    return {
      content: data.message.content,
      provider: 'ollama',
      model,
      tokensUsed: data.prompt_eval_count !== undefined && data.eval_count !== undefined
        ? data.prompt_eval_count + data.eval_count
        : undefined,
    };
  }
}
