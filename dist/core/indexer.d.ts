import { FileManager } from './fileManager.js';
import type { IndexCache, DailyEntry } from '../config/defaults.js';
export interface LinkedItem {
    dailyDate: string;
    itemIndex: number;
    text: string;
    entryId: string;
    score: number;
}
export interface CandidateItem {
    dailyDate: string;
    itemIndex: number;
    text: string;
    entryId: string;
    score: number;
}
export interface UnlinkedItem {
    dailyDate: string;
    itemIndex: number;
    text: string;
}
export interface DeduplicationResult {
    linked: LinkedItem[];
    candidates: CandidateItem[];
    unlinked: UnlinkedItem[];
}
export declare function extractKeywords(text: string): string[];
export declare function findKeywordCandidates(dailyText: string, entries: {
    id: string;
    type: 'task' | 'bug';
    title: string;
}[]): {
    id: string;
    score: number;
}[];
export declare function deduplicateDailyItems(dailyEntries: DailyEntry[], cache: IndexCache): DeduplicationResult;
export declare class Indexer {
    private fm;
    private root;
    private cachePath;
    constructor(root: string, fm: FileManager);
    buildIndex(): IndexCache;
    private scanDailysForMentions;
    loadCache(): IndexCache | null;
    private saveCache;
    /**
     * Get deduplicated activity count for a period.
     * Items that appear in both daily AND tasks/bugs are counted once.
     */
    getDeduplicatedCount(cache?: IndexCache): {
        uniqueTasks: number;
        uniqueBugs: number;
        dailyOnlyItems: number;
    };
    saveConfirmedLinks(matches: {
        entryId: string;
        dailyPath: string;
    }[], cache: IndexCache): void;
}
export declare function aiDeduplicateCandidates(candidates: CandidateItem[], provider: import('../ai/provider.js').AIProvider, cache: IndexCache): Promise<LinkedItem[]>;
//# sourceMappingURL=indexer.d.ts.map