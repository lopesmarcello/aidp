// OpenAI provider implementation
import OpenAI from 'openai';
import type { AIProvider, AIMessage, AIResponse, AICompletionOptions } from './provider.js';
import type { AidpConfig } from '../config/defaults.js';

export class OpenAIProvider implements AIProvider {
  name = 'openai';

  constructor(private config: AidpConfig) {}

  async isAvailable(): Promise<boolean> {
    return !!process.env['OPENAI_API_KEY'];
  }

  async complete(messages: AIMessage[], options?: AICompletionOptions): Promise<AIResponse> {
    const apiKey = process.env['OPENAI_API_KEY'];
    if (!apiKey) throw new Error('OPENAI_API_KEY não configurada');

    const client = new OpenAI({ apiKey });
    const model = this.config.ai.providers?.['openai']?.model ?? this.config.ai.model ?? 'gpt-4o-mini';

    const completion = await client.chat.completions.create({
      model,
      messages: messages.map(m => ({ role: m.role, content: m.content })),
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 2048,
    });

    const choice = completion.choices[0];
    return {
      content: choice.message.content ?? '',
      provider: 'openai',
      model,
      tokensUsed: completion.usage?.total_tokens,
    };
  }
}
