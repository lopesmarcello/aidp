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
export declare function createProvider(config: AidpConfig): AIProvider;
export declare function getAvailableProvider(config: AidpConfig): Promise<AIProvider>;
//# sourceMappingURL=provider.d.ts.map