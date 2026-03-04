import type { AIProvider, AIMessage, AIResponse, AICompletionOptions } from './provider.js';
import type { AidpConfig } from '../config/defaults.js';
export declare class GroqProvider implements AIProvider {
    private config;
    name: string;
    constructor(config: AidpConfig);
    isAvailable(): Promise<boolean>;
    complete(messages: AIMessage[], options?: AICompletionOptions): Promise<AIResponse>;
}
//# sourceMappingURL=groq.d.ts.map