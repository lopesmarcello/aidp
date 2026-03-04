import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { glob } from 'glob';
import {
  getCurrentDate,
  getMonthFilename,
  MONTHS_PT,
  type TaskFrontmatter,
  type BugFrontmatter,
  type DailyEntry,
  type DailyItem,
} from '../config/defaults.js';

export class FileManager {
  private root: string;

  constructor(root: string) {
    this.root = root;
  }

  // ─── Path Helpers ───────────────────────────────────────────

  private dailysDir(year?: number): string {
    const y = year || getCurrentDate().year;
    return path.join(this.root, 'dailys', String(y));
  }

  private tasksDir(year?: number, month?: number): string {
    const { year: cy, month: cm } = getCurrentDate();
    const y = year || cy;
    const m = month || cm;
    return path.join(this.root, 'tasks', String(y), getMonthFilename(m));
  }

  private bugsDir(year?: number, month?: number): string {
    const { year: cy, month: cm } = getCurrentDate();
    const y = year || cy;
    const m = month || cm;
    return path.join(this.root, 'bugs', String(y), getMonthFilename(m));
  }

  private reportsDir(year?: number): string {
    const y = year || getCurrentDate().year;
    return path.join(this.root, 'reports', String(y));
  }

  private ensureDir(dir: string): void {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  // ─── Daily Operations ──────────────────────────────────────

  getDailyPath(year?: number, month?: number): string {
    const { year: cy, month: cm } = getCurrentDate();
    const y = year || cy;
    const m = month || cm;
    const dir = this.dailysDir(y);
    return path.join(dir, `${getMonthFilename(m)}.md`);
  }

  addDailyEntry(text: string): { filePath: string; entry: string } {
    const { year, month, formatted } = getCurrentDate();
    const filePath = this.getDailyPath(year, month);
    const dir = path.dirname(filePath);
    this.ensureDir(dir);

    const monthName = MONTHS_PT[month];
    const title = `# Daily ${monthName.charAt(0).toUpperCase() + monthName.slice(1)} ${year}`;

    // Parse the entry to extract category and links
    const parsed = this.parseDailyItemText(text);
    let formattedText = '';
    if (parsed.category) {
      formattedText = `- [${parsed.category}] ${parsed.text}`;
    } else {
      formattedText = `- ${parsed.text}`;
    }
    if (parsed.isPending) {
      formattedText = `-> pendente: ${parsed.text}`;
    }

    if (!fs.existsSync(filePath)) {
      // Create new file
      const content = `${title}\n\n## ${formatted}\n${formattedText}\n`;
      fs.writeFileSync(filePath, content, 'utf-8');
    } else {
      // Append to existing file
      let content = fs.readFileSync(filePath, 'utf-8');
      const dateHeader = `## ${formatted}`;

      if (content.includes(dateHeader)) {
        // Add to today's section
        const lines = content.split('\n');
        const headerIndex = lines.findIndex(l => l.trim() === dateHeader);

        // Find the end of today's section (next ## or end of file)
        let insertIndex = headerIndex + 1;
        for (let i = headerIndex + 1; i < lines.length; i++) {
          if (lines[i].startsWith('## ')) break;
          insertIndex = i + 1;
        }

        lines.splice(insertIndex, 0, formattedText);
        content = lines.join('\n');
      } else {
        // Add new date section at the top (after title)
        const lines = content.split('\n');
        const titleIndex = lines.findIndex(l => l.startsWith('# '));
        const insertIndex = titleIndex >= 0 ? titleIndex + 1 : 0;
        lines.splice(insertIndex, 0, '', dateHeader, formattedText);
        content = lines.join('\n');
      }

      fs.writeFileSync(filePath, content, 'utf-8');
    }

    return { filePath, entry: formattedText };
  }

  readDaily(year?: number, month?: number): { content: string; entries: DailyEntry[] } | null {
    const filePath = this.getDailyPath(year, month);
    if (!fs.existsSync(filePath)) return null;

    const content = fs.readFileSync(filePath, 'utf-8');
    const entries = this.parseDailyContent(content);
    return { content, entries };
  }

  private parseDailyContent(content: string): DailyEntry[] {
    const entries: DailyEntry[] = [];
    const lines = content.split('\n');
    let currentDate = '';
    let currentItems: DailyItem[] = [];

    for (const line of lines) {
      const dateMatch = line.match(/^## (\d{2}\/\d{2}\/\d{2})/);
      if (dateMatch) {
        if (currentDate && currentItems.length > 0) {
          entries.push({ date: currentDate, items: currentItems });
        }
        currentDate = dateMatch[1];
        currentItems = [];
        continue;
      }

      if (!currentDate) continue;

      const trimmed = line.trim();
      if (trimmed.startsWith('- ') || trimmed.startsWith('-> ')) {
        currentItems.push(this.parseDailyItemLine(trimmed));
      }
    }

    if (currentDate && currentItems.length > 0) {
      entries.push({ date: currentDate, items: currentItems });
    }

    return entries;
  }

  private parseDailyItemLine(line: string): DailyItem {
    const isPending = line.startsWith('-> pendente:') || line.startsWith('->');
    let text = line.replace(/^->\s*(pendente:\s*)?/, '').replace(/^-\s*/, '').trim();

    // Extract category [xxx]
    let category: string | undefined;
    const catMatch = text.match(/^\[([^\]]+)\]\s*/);
    if (catMatch) {
      category = catMatch[1];
      text = text.slice(catMatch[0].length);
    }

    // Extract linked ID {TASK-001}
    let linkedId: string | undefined;
    const idMatch = text.match(/\{([A-Z]+-\d+)\}/);
    if (idMatch) {
      linkedId = idMatch[1];
    }

    return { text, category, linkedId, isPending };
  }

  private parseDailyItemText(text: string): DailyItem {
    let isPending = false;
    let processedText = text;

    if (processedText.toLowerCase().startsWith('pendente:')) {
      isPending = true;
      processedText = processedText.replace(/^pendente:\s*/i, '');
    }

    let category: string | undefined;
    const catMatch = processedText.match(/^\[([^\]]+)\]\s*/);
    if (catMatch) {
      category = catMatch[1];
      processedText = processedText.slice(catMatch[0].length);
    }

    let linkedId: string | undefined;
    const idMatch = processedText.match(/\{([A-Z]+-\d+)\}/);
    if (idMatch) {
      linkedId = idMatch[1];
    }

    return { text: processedText, category, linkedId, isPending };
  }

  // ─── Task Operations ───────────────────────────────────────

  addTask(description: string, options: { projeto?: string; tags?: string[] } = {}): {
    filePath: string;
    id: string;
  } {
    const { year, month, formatted } = getCurrentDate();
    const dir = this.tasksDir(year, month);
    this.ensureDir(dir);

    const id = this.getNextId('TASK', dir);
    const filePath = path.join(dir, `${id}.md`);

    const frontmatter: TaskFrontmatter = {
      id,
      data: formatted,
      projeto: options.projeto,
      tags: options.tags || [],
      status: 'concluída',
    };

    // Remove undefined fields
    const cleanFm = Object.fromEntries(
      Object.entries(frontmatter).filter(([_, v]) => v !== undefined)
    );

    const content = matter.stringify(`# ${description}\n`, cleanFm);
    fs.writeFileSync(filePath, content, 'utf-8');

    return { filePath, id };
  }

  readTasks(year?: number, month?: number): { id: string; title: string; data: TaskFrontmatter; filePath: string }[] {
    const { year: cy, month: cm } = getCurrentDate();
    const dir = this.tasksDir(year || cy, month || cm);

    if (!fs.existsSync(dir)) return [];

    const files = fs.readdirSync(dir).filter(f => f.endsWith('.md'));
    return files.map(f => {
      const filePath = path.join(dir, f);
      const raw = fs.readFileSync(filePath, 'utf-8');
      const { data, content } = matter(raw);
      const titleMatch = content.match(/^#\s+(.+)/m);
      return {
        id: data.id || f.replace('.md', ''),
        title: titleMatch ? titleMatch[1] : f,
        data: data as TaskFrontmatter,
        filePath,
      };
    });
  }

  readAllTasks(year?: number): { id: string; title: string; data: TaskFrontmatter; filePath: string }[] {
    const y = year || getCurrentDate().year;
    const baseDir = path.join(this.root, 'tasks', String(y));
    if (!fs.existsSync(baseDir)) return [];

    const results: ReturnType<typeof this.readTasks> = [];
    const months = fs.readdirSync(baseDir).filter(d =>
      fs.statSync(path.join(baseDir, d)).isDirectory()
    );

    for (const monthDir of months) {
      const monthNum = parseInt(monthDir.split('-')[0], 10);
      if (!isNaN(monthNum)) {
        results.push(...this.readTasks(y, monthNum));
      }
    }

    return results;
  }

  // ─── Bug Operations ────────────────────────────────────────

  addBug(description: string, options: { projeto?: string; severity?: string; tags?: string[] } = {}): {
    filePath: string;
    id: string;
  } {
    const { year, month, formatted } = getCurrentDate();
    const dir = this.bugsDir(year, month);
    this.ensureDir(dir);

    const id = this.getNextId('BUG', dir);
    const filePath = path.join(dir, `${id}.md`);

    const frontmatter: BugFrontmatter = {
      id,
      data: formatted,
      projeto: options.projeto,
      severity: (options.severity as BugFrontmatter['severity']) || undefined,
      tags: options.tags || [],
    };

    const cleanFm = Object.fromEntries(
      Object.entries(frontmatter).filter(([_, v]) => v !== undefined)
    );

    const content = matter.stringify(`# ${description}\n`, cleanFm);
    fs.writeFileSync(filePath, content, 'utf-8');

    return { filePath, id };
  }

  readBugs(year?: number, month?: number): { id: string; title: string; data: BugFrontmatter; filePath: string }[] {
    const { year: cy, month: cm } = getCurrentDate();
    const dir = this.bugsDir(year || cy, month || cm);

    if (!fs.existsSync(dir)) return [];

    const files = fs.readdirSync(dir).filter(f => f.endsWith('.md'));
    return files.map(f => {
      const filePath = path.join(dir, f);
      const raw = fs.readFileSync(filePath, 'utf-8');
      const { data, content } = matter(raw);
      const titleMatch = content.match(/^#\s+(.+)/m);
      return {
        id: data.id || f.replace('.md', ''),
        title: titleMatch ? titleMatch[1] : f,
        data: data as BugFrontmatter,
        filePath,
      };
    });
  }

  readAllBugs(year?: number): { id: string; title: string; data: BugFrontmatter; filePath: string }[] {
    const y = year || getCurrentDate().year;
    const baseDir = path.join(this.root, 'bugs', String(y));
    if (!fs.existsSync(baseDir)) return [];

    const results: ReturnType<typeof this.readBugs> = [];
    const months = fs.readdirSync(baseDir).filter(d =>
      fs.statSync(path.join(baseDir, d)).isDirectory()
    );

    for (const monthDir of months) {
      const monthNum = parseInt(monthDir.split('-')[0], 10);
      if (!isNaN(monthNum)) {
        results.push(...this.readBugs(y, monthNum));
      }
    }

    return results;
  }

  // ─── ID Generation ─────────────────────────────────────────

  private getNextId(prefix: string, dir: string): string {
    if (!fs.existsSync(dir)) return `${prefix}-001`;

    const files = fs.readdirSync(dir).filter(f => f.startsWith(prefix));
    const numbers = files
      .map(f => {
        const match = f.match(new RegExp(`${prefix}-(\\d+)`));
        return match ? parseInt(match[1], 10) : 0;
      })
      .filter(n => n > 0);

    const next = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
    return `${prefix}-${String(next).padStart(3, '0')}`;
  }

  // ─── Search ────────────────────────────────────────────────

  async searchAll(term: string): Promise<{ file: string; line: string; lineNum: number }[]> {
    const results: { file: string; line: string; lineNum: number }[] = [];
    const pattern = path.join(this.root, '{dailys,tasks,bugs,reports}/**/*.md');
    const files = await glob(pattern);

    const lowerTerm = term.toLowerCase();
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf-8');
      const lines = content.split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].toLowerCase().includes(lowerTerm)) {
          results.push({
            file: path.relative(this.root, file),
            line: lines[i].trim(),
            lineNum: i + 1,
          });
        }
      }
    }

    return results;
  }

  // ─── Stats ─────────────────────────────────────────────────

  getStats(year?: number, month?: number): {
    totalDailyEntries: number;
    totalTasks: number;
    totalBugs: number;
    daysWithDaily: number;
    pendingItems: number;
  } {
    const daily = this.readDaily(year, month);
    const tasks = month ? this.readTasks(year, month) : this.readAllTasks(year);
    const bugs = month ? this.readBugs(year, month) : this.readAllBugs(year);

    let totalDailyEntries = 0;
    let daysWithDaily = 0;
    let pendingItems = 0;

    if (daily) {
      daysWithDaily = daily.entries.length;
      for (const entry of daily.entries) {
        totalDailyEntries += entry.items.length;
        pendingItems += entry.items.filter(i => i.isPending).length;
      }
    }

    return {
      totalDailyEntries,
      totalTasks: tasks.length,
      totalBugs: bugs.length,
      daysWithDaily,
      pendingItems,
    };
  }
}
