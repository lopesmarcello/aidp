// AI provider abstraction layer for aidp-cli

import { AidpConfig } from '../config/defaults.js';

export interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AIResponse {
  content: string;
  provider: string;
  model: string;
  tokensUsed?: number;
}

export interface AICompletionOptions {
  temperature?: number;
  maxTokens?: number;
}

export interface AIProvider {
  name: string;
  isAvailable(): Promise<boolean>;
  complete(messages: AIMessage[], options?: AICompletionOptions): Promise<AIResponse>;
}

export function createProvider(config: AidpConfig): AIProvider {
  const providerName = config.ai.provider;

  // Lazy imports to avoid loading unused SDKs
  switch (providerName) {
    case 'anthropic':
      return createAnthropicProvider(config);
    case 'openai':
      return createOpenAIProvider(config);
    case 'groq':
      return createGroqProvider(config);
    case 'ollama':
      return createOllamaProvider(config);
    case 'free':
    default:
      // 'free' defaults to groq with free tier
      return createGroqProvider(config);
  }
}

export async function getAvailableProvider(config: AidpConfig): Promise<AIProvider> {
  const primary = createProvider(config);

  if (await primary.isAvailable()) {
    return primary;
  }

  // Try fallback provider
  const fallbackName = config.ai.fallback?.provider;
  if (fallbackName && fallbackName !== config.ai.provider) {
    const fallbackConfig: AidpConfig = {
      ...config,
      ai: { ...config.ai, provider: fallbackName as AidpConfig['ai']['provider'], model: config.ai.fallback.model },
    };
    const fallback = createProvider(fallbackConfig);
    if (await fallback.isAvailable()) {
      return fallback;
    }
  }

  throw new Error(
    `Nenhum provider de IA disponível. Configure uma API key em .aidp/.env\n` +
    `Providers suportados: anthropic, openai, groq, ollama`,
  );
}

// Lazy provider factories — actual implementations are in separate files
function createAnthropicProvider(config: AidpConfig): AIProvider {
  return {
    name: 'anthropic',
    async isAvailable() {
      const { AnthropicProvider } = await import('./anthropic.js');
      return new AnthropicProvider(config).isAvailable();
    },
    async complete(messages, options) {
      const { AnthropicProvider } = await import('./anthropic.js');
      return new AnthropicProvider(config).complete(messages, options);
    },
  };
}

function createOpenAIProvider(config: AidpConfig): AIProvider {
  return {
    name: 'openai',
    async isAvailable() {
      const { OpenAIProvider } = await import('./openai.js');
      return new OpenAIProvider(config).isAvailable();
    },
    async complete(messages, options) {
      const { OpenAIProvider } = await import('./openai.js');
      return new OpenAIProvider(config).complete(messages, options);
    },
  };
}

function createGroqProvider(config: AidpConfig): AIProvider {
  return {
    name: 'groq',
    async isAvailable() {
      const { GroqProvider } = await import('./groq.js');
      return new GroqProvider(config).isAvailable();
    },
    async complete(messages, options) {
      const { GroqProvider } = await import('./groq.js');
      return new GroqProvider(config).complete(messages, options);
    },
  };
}

function createOllamaProvider(config: AidpConfig): AIProvider {
  return {
    name: 'ollama',
    async isAvailable() {
      const { OllamaProvider } = await import('./ollama.js');
      return new OllamaProvider(config).isAvailable();
    },
    async complete(messages, options) {
      const { OllamaProvider } = await import('./ollama.js');
      return new OllamaProvider(config).complete(messages, options);
    },
  };
}
