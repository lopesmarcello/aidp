export class OllamaProvider {
    config;
    name = 'ollama';
    constructor(config) {
        this.config = config;
    }
    get baseUrl() {
        return this.config.ai.providers?.['ollama']?.base_url ?? 'http://localhost:11434';
    }
    async isAvailable() {
        try {
            const res = await fetch(`${this.baseUrl}/api/tags`);
            return res.ok;
        }
        catch {
            return false;
        }
    }
    async complete(messages, options) {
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
        const data = await res.json();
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
//# sourceMappingURL=ollama.js.map