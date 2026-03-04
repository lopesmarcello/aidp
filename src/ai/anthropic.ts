// Anthropic Claude provider implementation
import Anthropic from '@anthropic-ai/sdk';
import type { AIProvider, AIMessage, AIResponse, AICompletionOptions } from './provider.js';
import type { AidpConfig } from '../config/defaults.js';

export class AnthropicProvider implements AIProvider {
  name = 'anthropic';

  constructor(private config: AidpConfig) {}

  async isAvailable(): Promise<boolean> {
    return !!process.env['ANTHROPIC_API_KEY'];
  }

  async complete(messages: AIMessage[], options?: AICompletionOptions): Promise<AIResponse> {
    const apiKey = process.env['ANTHROPIC_API_KEY'];
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY não configurada');

    const client = new Anthropic({ apiKey });
    const model = this.config.ai.providers?.['anthropic']?.model ?? this.config.ai.model ?? 'claude-haiku-4-5-20251001';

    // Anthropic separates system messages from user/assistant messages
    const systemMessage = messages.find(m => m.role === 'system');
    const conversationMessages = messages.filter(m => m.role !== 'system');

    const response = await client.messages.create({
      model,
      max_tokens: options?.maxTokens ?? 2048,
      system: systemMessage?.content,
      messages: conversationMessages.map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
      ...(options?.temperature !== undefined ? { temperature: options.temperature } : {}),
    });

    const content = response.content[0];
    return {
      content: content.type === 'text' ? content.text : '',
      provider: 'anthropic',
      model,
      tokensUsed: response.usage.input_tokens + response.usage.output_tokens,
    };
  }
}
