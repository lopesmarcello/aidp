// Groq provider implementation
import Groq from 'groq-sdk';
export class GroqProvider {
    config;
    name = 'groq';
    constructor(config) {
        this.config = config;
    }
    async isAvailable() {
        return !!process.env['GROQ_API_KEY'];
    }
    async complete(messages, options) {
        const apiKey = process.env['GROQ_API_KEY'];
        if (!apiKey)
            throw new Error('GROQ_API_KEY não configurada');
        const client = new Groq({ apiKey });
        const model = this.config.ai.providers?.['groq']?.model ?? this.config.ai.model ?? 'llama-3.1-8b-instant';
        const completion = await client.chat.completions.create({
            model,
            messages: messages.map(m => ({ role: m.role, content: m.content })),
            temperature: options?.temperature ?? 0.7,
            max_tokens: options?.maxTokens ?? 2048,
        });
        const choice = completion.choices[0];
        return {
            content: choice.message.content ?? '',
            provider: 'groq',
            model,
            tokensUsed: completion.usage
                ? completion.usage.prompt_tokens + completion.usage.completion_tokens
                : undefined,
        };
    }
}
//# sourceMappingURL=groq.js.map