export interface AidpConfig {
    user: {
        nome: string;
        idioma: string;
    };
    ai: {
        provider: 'anthropic' | 'openai' | 'groq' | 'ollama' | 'free';
        model: string;
        fallback: {
            provider: string;
            model: string;
        };
        providers: Record<string, {
            api_key_env?: string;
            base_url?: string;
            model?: string;
        }>;
    };
    export: {
        template: string;
        include_charts: boolean;
    };
}
export declare const DEFAULT_CONFIG: AidpConfig;
export interface TaskFrontmatter {
    id: string;
    data: string;
    projeto?: string;
    tags?: string[];
    status?: string;
}
export interface BugFrontmatter {
    id: string;
    data: string;
    projeto?: string;
    severity?: 'baixa' | 'media' | 'alta' | 'critica';
    tags?: string[];
}
export interface DailyEntry {
    date: string;
    items: DailyItem[];
}
export interface DailyItem {
    text: string;
    category?: string;
    linkedId?: string;
    isPending?: boolean;
}
export interface IndexEntry {
    id: string;
    type: 'task' | 'bug';
    file: string;
    title: string;
    date: string;
    projeto?: string;
    mentions: string[];
}
export interface IndexCache {
    version: number;
    updatedAt: string;
    entries: Record<string, IndexEntry>;
}
export declare const MONTHS_PT: Record<number, string>;
export declare function getMonthFilename(month: number): string;
export declare function getCurrentDate(): {
    year: number;
    month: number;
    day: number;
    formatted: string;
};
//# sourceMappingURL=defaults.d.ts.map