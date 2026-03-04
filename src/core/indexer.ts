import fs from 'node:fs';
import path from 'node:path';
import { FileManager } from './fileManager.js';
import { getConfigDir } from '../config/loader.js';
import type { IndexCache, IndexEntry } from '../config/defaults.js';

export class Indexer {
  private fm: FileManager;
  private root: string;
  private cachePath: string;

  constructor(root: string, fm: FileManager) {
    this.root = root;
    this.fm = fm;
    this.cachePath = path.join(getConfigDir(root), 'cache', 'index.json');
  }

  buildIndex(): IndexCache {
    const entries: Record<string, IndexEntry> = {};

    // Index all tasks
    const tasks = this.fm.readAllTasks();
    for (const task of tasks) {
      entries[task.id] = {
        id: task.id,
        type: 'task',
        file: path.relative(this.root, task.filePath),
        title: task.title,
        date: task.data.data,
        projeto: task.data.projeto,
        mentions: [],
      };
    }

    // Index all bugs
    const bugs = this.fm.readAllBugs();
    for (const bug of bugs) {
      entries[bug.id] = {
        id: bug.id,
        type: 'bug',
        file: path.relative(this.root, bug.filePath),
        title: bug.title,
        date: bug.data.data,
        projeto: bug.data.projeto,
        mentions: [],
      };
    }

    // Scan dailys for mentions
    const dailysBase = path.join(this.root, 'dailys');
    if (fs.existsSync(dailysBase)) {
      this.scanDailysForMentions(dailysBase, entries);
    }

    const cache: IndexCache = {
      version: 1,
      updatedAt: new Date().toISOString(),
      entries,
    };

    this.saveCache(cache);
    return cache;
  }

  private scanDailysForMentions(dailysBase: string, entries: Record<string, IndexEntry>): void {
    const years = fs.readdirSync(dailysBase).filter(d =>
      fs.statSync(path.join(dailysBase, d)).isDirectory()
    );

    for (const year of years) {
      const yearDir = path.join(dailysBase, year);
      const files = fs.readdirSync(yearDir).filter(f => f.endsWith('.md'));

      for (const file of files) {
        const filePath = path.join(yearDir, file);
        const content = fs.readFileSync(filePath, 'utf-8');
        const relPath = path.relative(this.root, filePath);

        // Find all {ID} references
        const matches = content.matchAll(/\{([A-Z]+-\d+)\}/g);
        for (const match of matches) {
          const id = match[1];
          if (entries[id] && !entries[id].mentions.includes(relPath)) {
            entries[id].mentions.push(relPath);
          }
        }
      }
    }
  }

  loadCache(): IndexCache | null {
    if (!fs.existsSync(this.cachePath)) return null;
    try {
      const raw = fs.readFileSync(this.cachePath, 'utf-8');
      return JSON.parse(raw) as IndexCache;
    } catch {
      return null;
    }
  }

  private saveCache(cache: IndexCache): void {
    const dir = path.dirname(this.cachePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(this.cachePath, JSON.stringify(cache, null, 2), 'utf-8');
  }

  /**
   * Get deduplicated activity count for a period.
   * Items that appear in both daily AND tasks/bugs are counted once.
   */
  getDeduplicatedCount(cache?: IndexCache): {
    uniqueTasks: number;
    uniqueBugs: number;
    dailyOnlyItems: number;
  } {
    const index = cache || this.buildIndex();
    let uniqueTasks = 0;
    let uniqueBugs = 0;

    for (const entry of Object.values(index.entries)) {
      if (entry.type === 'task') uniqueTasks++;
      if (entry.type === 'bug') uniqueBugs++;
    }

    // Daily-only items = items in daily that don't reference any task/bug
    // This requires parsing dailys, which we do in summary
    return { uniqueTasks, uniqueBugs, dailyOnlyItems: 0 };
  }
}
