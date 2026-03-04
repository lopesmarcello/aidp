import type { AIProvider, AIMessage, AIResponse, AICompletionOptions } from './provider.js';
import type { AidpConfig } from '../config/defaults.js';
export declare class OllamaProvider implements AIProvider {
    private config;
    name: string;
    constructor(config: AidpConfig);
    private get baseUrl();
    isAvailable(): Promise<boolean>;
    complete(messages: AIMessage[], options?: AICompletionOptions): Promise<AIResponse>;
}
//# sourceMappingURL=ollama.d.ts.map