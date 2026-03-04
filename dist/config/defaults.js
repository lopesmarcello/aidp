// aidp-cli config types and defaults
export const DEFAULT_CONFIG = {
    user: {
        nome: 'Dev',
        idioma: 'pt-br',
    },
    ai: {
        provider: 'free',
        model: 'llama-3.1-8b-instant',
        fallback: {
            provider: 'groq',
            model: 'llama-3.1-8b-instant',
        },
        providers: {
            anthropic: { api_key_env: 'ANTHROPIC_API_KEY' },
            openai: { api_key_env: 'OPENAI_API_KEY' },
            groq: { api_key_env: 'GROQ_API_KEY' },
            ollama: { base_url: 'http://localhost:11434', model: 'llama3.1' },
        },
    },
    export: {
        template: 'default',
        include_charts: true,
    },
};
export const MONTHS_PT = {
    1: 'janeiro', 2: 'fevereiro', 3: 'marco', 4: 'abril',
    5: 'maio', 6: 'junho', 7: 'julho', 8: 'agosto',
    9: 'setembro', 10: 'outubro', 11: 'novembro', 12: 'dezembro',
};
export function getMonthFilename(month) {
    const num = String(month).padStart(2, '0');
    return `${num}-${MONTHS_PT[month]}`;
}
export function getCurrentDate() {
    const now = new Date();
    return {
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        day: now.getDate(),
        formatted: `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getFullYear()).slice(2)}`,
    };
}
//# sourceMappingURL=defaults.js.map