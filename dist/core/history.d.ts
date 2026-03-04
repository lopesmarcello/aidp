/** Returns up to n most recently used projects, merged with config.toml projects list. */
export declare function getRecentProjects(n?: number, root?: string): string[];
/** Returns up to n most recently used tags. */
export declare function getRecentTags(n?: number, root?: string): string[];
/** Records a project as recently used (prepends, deduplicates, caps at MAX_ENTRIES). */
export declare function recordProject(project: string, root?: string): void;
/** Records multiple tags as recently used. */
export declare function recordTags(tags: string[], root?: string): void;
//# sourceMappingURL=history.d.ts.map