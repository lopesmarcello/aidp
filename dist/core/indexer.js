import fs from 'node:fs';
import path from 'node:path';
import { getConfigDir } from '../config/loader.js';
// ─── Keyword Deduplication ────────────────────────────────────────────────────
const PT_STOPWORDS = new Set([
    'de', 'da', 'do', 'das', 'dos', 'para', 'com', 'em', 'e', 'a', 'o', 'as',
    'os', 'um', 'uma', 'por', 'no', 'na', 'nos', 'nas', 'ao', 'aos', 'às',
    'se', 'que', 'ou', 'mas', 'mais', 'já', 'foi', 'é', 'são', 'tem', 'na',
    'the', 'of', 'in', 'to', 'and', 'for', 'on', 'with', 'a', 'an',
]);
export function extractKeywords(text) {
    return text
        .toLowerCase()
        .replace(/[^a-záéíóúâêîôûãõäëïöüçñ0-9\s-]/gi, ' ')
        .split(/\s+/)
        .filter(w => w.length >= 3 && !PT_STOPWORDS.has(w));
}
export function findKeywordCandidates(dailyText, entries) {
    const dailyKw = new Set(extractKeywords(dailyText));
    if (dailyKw.size === 0)
        return [];
    return entries
        .map(entry => {
        const entryKw = extractKeywords(entry.title);
        if (entryKw.length === 0)
            return null;
        const matches = entryKw.filter(w => dailyKw.has(w)).length;
        const score = matches / Math.max(dailyKw.size, entryKw.length);
        return score > 0 ? { id: entry.id, score } : null;
    })
        .filter((r) => r !== null && r.score > 0.3)
        .sort((a, b) => b.score - a.score);
}
export function deduplicateDailyItems(dailyEntries, cache) {
    const linked = [];
    const candidates = [];
    const unlinked = [];
    const indexEntries = Object.values(cache.entries).map(e => ({
        id: e.id,
        type: e.type,
        title: e.title,
    }));
    for (const entry of dailyEntries) {
        for (let i = 0; i < entry.items.length; i++) {
            const item = entry.items[i];
            // 1) Explicit {ID} link
            if (item.linkedId && cache.entries[item.linkedId]) {
                linked.push({
                    dailyDate: entry.date,
                    itemIndex: i,
                    text: item.text,
                    entryId: item.linkedId,
                    score: 1.0,
                });
                continue;
            }
            // 2) Keyword matching
            const kw = findKeywordCandidates(item.text, indexEntries);
            if (kw.length > 0) {
                const best = kw[0];
                if (best.score >= 0.7) {
                    linked.push({
                        dailyDate: entry.date,
                        itemIndex: i,
                        text: item.text,
                        entryId: best.id,
                        score: best.score,
                    });
                }
                else {
                    candidates.push({
                        dailyDate: entry.date,
                        itemIndex: i,
                        text: item.text,
                        entryId: best.id,
                        score: best.score,
                    });
                }
                continue;
            }
            unlinked.push({ dailyDate: entry.date, itemIndex: i, text: item.text });
        }
    }
    return { linked, candidates, unlinked };
}
export class Indexer {
    fm;
    root;
    cachePath;
    constructor(root, fm) {
        this.root = root;
        this.fm = fm;
        this.cachePath = path.join(getConfigDir(root), 'cache', 'index.json');
    }
    buildIndex() {
        const entries = {};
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
        const cache = {
            version: 1,
            updatedAt: new Date().toISOString(),
            entries,
        };
        this.saveCache(cache);
        return cache;
    }
    scanDailysForMentions(dailysBase, entries) {
        const years = fs.readdirSync(dailysBase).filter(d => fs.statSync(path.join(dailysBase, d)).isDirectory());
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
    loadCache() {
        if (!fs.existsSync(this.cachePath))
            return null;
        try {
            const raw = fs.readFileSync(this.cachePath, 'utf-8');
            return JSON.parse(raw);
        }
        catch {
            return null;
        }
    }
    saveCache(cache) {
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
    getDeduplicatedCount(cache) {
        const index = cache || this.buildIndex();
        let uniqueTasks = 0;
        let uniqueBugs = 0;
        for (const entry of Object.values(index.entries)) {
            if (entry.type === 'task')
                uniqueTasks++;
            if (entry.type === 'bug')
                uniqueBugs++;
        }
        // Daily-only items = items in daily that don't reference any task/bug
        // This requires parsing dailys, which we do in summary
        return { uniqueTasks, uniqueBugs, dailyOnlyItems: 0 };
    }
    saveConfirmedLinks(matches, cache) {
        for (const match of matches) {
            if (cache.entries[match.entryId] && !cache.entries[match.entryId].mentions.includes(match.dailyPath)) {
                cache.entries[match.entryId].mentions.push(match.dailyPath);
            }
        }
        cache.updatedAt = new Date().toISOString();
        const dir = path.dirname(this.cachePath);
        if (!fs.existsSync(dir))
            fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(this.cachePath, JSON.stringify(cache, null, 2), 'utf-8');
    }
}
// ─── AI Deduplication ─────────────────────────────────────────────────────────
export async function aiDeduplicateCandidates(candidates, provider, cache) {
    if (candidates.length === 0)
        return [];
    const { buildDeduplicationPrompt } = await import('../ai/prompts.js');
    const dedupData = {
        dailyItems: candidates.map((c, i) => ({
            text: c.text,
            date: c.dailyDate,
            index: i,
        })),
        entries: candidates.map(c => ({
            id: c.entryId,
            type: cache.entries[c.entryId]?.type ?? 'task',
            title: cache.entries[c.entryId]?.title ?? c.entryId,
        })),
    };
    try {
        const messages = buildDeduplicationPrompt(dedupData);
        const response = await provider.complete(messages, { temperature: 0.1, maxTokens: 1024 });
        // Extract JSON from response (may be wrapped in markdown code blocks)
        const jsonMatch = response.content.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            console.warn('aidp: resposta de deduplicação não contém JSON válido');
            return [];
        }
        const parsed = JSON.parse(jsonMatch[0]);
        return parsed.matches
            .filter(m => m.confidence >= 0.7)
            .map(m => ({
            dailyDate: candidates[m.dailyIndex].dailyDate,
            itemIndex: candidates[m.dailyIndex].itemIndex,
            text: candidates[m.dailyIndex].text,
            entryId: m.entryId,
            score: m.confidence,
        }));
    }
    catch (err) {
        console.warn('aidp: falha na deduplicação por IA:', err instanceof Error ? err.message : err);
        return [];
    }
}
//# sourceMappingURL=indexer.js.map