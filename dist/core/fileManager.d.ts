import { type TaskFrontmatter, type BugFrontmatter, type DailyEntry } from '../config/defaults.js';
export declare class FileManager {
    private root;
    constructor(root: string);
    private dailysDir;
    private tasksDir;
    private bugsDir;
    private reportsDir;
    private ensureDir;
    getDailyPath(year?: number, month?: number): string;
    addDailyEntry(text: string): {
        filePath: string;
        entry: string;
    };
    readDaily(year?: number, month?: number): {
        content: string;
        entries: DailyEntry[];
    } | null;
    private parseDailyContent;
    private parseDailyItemLine;
    private parseDailyItemText;
    addTask(description: string, options?: {
        projeto?: string;
        tags?: string[];
    }): {
        filePath: string;
        id: string;
    };
    readTasks(year?: number, month?: number): {
        id: string;
        title: string;
        data: TaskFrontmatter;
        filePath: string;
    }[];
    readAllTasks(year?: number): {
        id: string;
        title: string;
        data: TaskFrontmatter;
        filePath: string;
    }[];
    addBug(description: string, options?: {
        projeto?: string;
        severity?: string;
        tags?: string[];
    }): {
        filePath: string;
        id: string;
    };
    readBugs(year?: number, month?: number): {
        id: string;
        title: string;
        data: BugFrontmatter;
        filePath: string;
    }[];
    readAllBugs(year?: number): {
        id: string;
        title: string;
        data: BugFrontmatter;
        filePath: string;
    }[];
    private getNextId;
    searchAll(term: string): Promise<{
        file: string;
        line: string;
        lineNum: number;
    }[]>;
    getStats(year?: number, month?: number): {
        totalDailyEntries: number;
        totalTasks: number;
        totalBugs: number;
        daysWithDaily: number;
        pendingItems: number;
    };
}
//# sourceMappingURL=fileManager.d.ts.map