import type { AIMessage } from './provider.js';
import type { DailyEntry, TaskFrontmatter, BugFrontmatter } from '../config/defaults.js';
export interface SummaryData {
    period: string;
    userName: string;
    dailyEntries: DailyEntry[];
    tasks: {
        id: string;
        title: string;
        data: TaskFrontmatter;
    }[];
    bugs: {
        id: string;
        title: string;
        data: BugFrontmatter;
    }[];
    deduplicatedCount: {
        linkedTasks: number;
        linkedBugs: number;
        dailyOnlyItems: number;
        totalUnique: number;
    };
}
export interface DeduplicationData {
    dailyItems: {
        text: string;
        date: string;
        index: number;
    }[];
    entries: {
        id: string;
        type: 'task' | 'bug';
        title: string;
    }[];
}
export declare function buildSummaryPrompt(data: SummaryData): AIMessage[];
export declare function buildDeduplicationPrompt(data: DeduplicationData): AIMessage[];
//# sourceMappingURL=prompts.d.ts.map