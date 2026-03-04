import fs from 'node:fs';
import path from 'node:path';
import { getConfigDir, findProjectRoot, loadConfig } from '../config/loader.js';

const MAX_ENTRIES = 20;

interface HistoryStore {
  projects: string[];
  tags: string[];
}

function getHistoryPath(root?: string): string {
  const r = root ?? findProjectRoot();
  return path.join(getConfigDir(r), 'cache', 'history.json');
}

function readStore(root?: string): HistoryStore {
  const histPath = getHistoryPath(root);
  if (!fs.existsSync(histPath)) return { projects: [], tags: [] };
  try {
    const raw = fs.readFileSync(histPath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<HistoryStore>;
    return {
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      tags: Array.isArray(parsed.tags) ? parsed.tags : [],
    };
  } catch {
    return { projects: [], tags: [] };
  }
}

function writeStore(store: HistoryStore, root?: string): void {
  const histPath = getHistoryPath(root);
  const dir = path.dirname(histPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(histPath, JSON.stringify(store, null, 2), 'utf-8');
}

/** Returns up to n most recently used projects, merged with config.toml projects list. */
export function getRecentProjects(n = 5, root?: string): string[] {
  const store = readStore(root);
  const config = loadConfig(root) as unknown as Record<string, unknown>;

  // Merge projects from config.toml if field exists
  const configProjects: string[] = Array.isArray(config['projects'])
    ? (config['projects'] as string[])
    : [];

  const merged = Array.from(new Set([...store.projects, ...configProjects]));
  return merged.slice(0, n);
}

/** Returns up to n most recently used tags. */
export function getRecentTags(n = 5, root?: string): string[] {
  const store = readStore(root);
  const unique = Array.from(new Set(store.tags));
  return unique.slice(0, n);
}

/** Records a project as recently used (prepends, deduplicates, caps at MAX_ENTRIES). */
export function recordProject(project: string, root?: string): void {
  if (!project.trim()) return;
  const store = readStore(root);
  const filtered = store.projects.filter(p => p !== project);
  store.projects = [project, ...filtered].slice(0, MAX_ENTRIES);
  writeStore(store, root);
}

/** Records multiple tags as recently used. */
export function recordTags(tags: string[], root?: string): void {
  if (tags.length === 0) return;
  const store = readStore(root);
  const newTags = [...tags.filter(t => t.trim()), ...store.tags.filter(t => !tags.includes(t))];
  store.tags = newTags.slice(0, MAX_ENTRIES);
  writeStore(store, root);
}
