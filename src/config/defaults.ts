// aidp-cli config types and defaults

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

export const DEFAULT_CONFIG: AidpConfig = {
  user: {
    nome: 'Dev',
    idioma: 'pt-br',
  },
  ai: {
    provider: 'free',
    model: 'llama-3.1-8b-instant',
    fallback: {
      provider: 'groq',
      model: 'llama-3.1-8b-instant',
    },
    providers: {
      anthropic: { api_key_env: 'ANTHROPIC_API_KEY' },
      openai: { api_key_env: 'OPENAI_API_KEY' },
      groq: { api_key_env: 'GROQ_API_KEY' },
      ollama: { base_url: 'http://localhost:11434', model: 'llama3.1' },
    },
  },
  export: {
    template: 'default',
    include_charts: true,
  },
};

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
  date: string;       // DD/MM/YY
  items: DailyItem[];
}

export interface DailyItem {
  text: string;
  category?: string;   // tag entre colchetes [infra], [reunião]
  linkedId?: string;    // {TASK-001} ou {BUG-001}
  isPending?: boolean;  // -> pendente:
}

export interface IndexEntry {
  id: string;
  type: 'task' | 'bug';
  file: string;
  title: string;
  date: string;
  projeto?: string;
  mentions: string[];   // paths de dailys que mencionam este id
}

export interface IndexCache {
  version: number;
  updatedAt: string;
  entries: Record<string, IndexEntry>;
}

export const MONTHS_PT: Record<number, string> = {
  1: 'janeiro', 2: 'fevereiro', 3: 'marco', 4: 'abril',
  5: 'maio', 6: 'junho', 7: 'julho', 8: 'agosto',
  9: 'setembro', 10: 'outubro', 11: 'novembro', 12: 'dezembro',
};

export function getMonthFilename(month: number): string {
  const num = String(month).padStart(2, '0');
  return `${num}-${MONTHS_PT[month]}`;
}

export function getCurrentDate(): { year: number; month: number; day: number; formatted: string } {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
    formatted: `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getFullYear()).slice(2)}`,
  };
}
