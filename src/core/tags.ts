import fs from 'node:fs';
import path from 'node:path';
import { getConfigDir, findProjectRoot } from '../config/loader.js';

interface TagsStore {
  tags: string[];
}

function getTagsPath(root?: string): string {
  const r = root ?? findProjectRoot();
  return path.join(getConfigDir(r), 'cache', 'tags.json');
}

function readStore(root?: string): TagsStore {
  const tagsPath = getTagsPath(root);
  if (!fs.existsSync(tagsPath)) return { tags: [] };
  try {
    const raw = fs.readFileSync(tagsPath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<TagsStore>;
    return { tags: Array.isArray(parsed.tags) ? parsed.tags : [] };
  } catch {
    return { tags: [] };
  }
}

function writeStore(store: TagsStore, root?: string): void {
  const tagsPath = getTagsPath(root);
  const dir = path.dirname(tagsPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(tagsPath, JSON.stringify(store, null, 2), 'utf-8');
}

/** Returns all persisted custom tags. */
export function getCustomTags(root?: string): string[] {
  return readStore(root).tags;
}

/**
 * Adds a new custom tag if it doesn't already exist (case insensitive).
 * Returns true if added, false if it was a duplicate.
 */
export function addCustomTag(tag: string, root?: string): boolean {
  const trimmed = tag.trim();
  if (!trimmed) return false;
  const store = readStore(root);
  const exists = store.tags.some(t => t.toLowerCase() === trimmed.toLowerCase());
  if (exists) return false;
  store.tags = [trimmed, ...store.tags];
  writeStore(store, root);
  return true;
}
