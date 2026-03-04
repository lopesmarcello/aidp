// Prompt templates for aidp AI operations
import type { AIMessage } from './provider.js';
import type { DailyEntry, TaskFrontmatter, BugFrontmatter } from '../config/defaults.js';

export interface SummaryData {
  period: string;          // ex: "Março 2026"
  userName: string;
  dailyEntries: DailyEntry[];
  tasks: { id: string; title: string; data: TaskFrontmatter }[];
  bugs: { id: string; title: string; data: BugFrontmatter }[];
  deduplicatedCount: {
    linkedTasks: number;
    linkedBugs: number;
    dailyOnlyItems: number;
    totalUnique: number;
  };
}

export interface DeduplicationData {
  dailyItems: { text: string; date: string; index: number }[];
  entries: { id: string; type: 'task' | 'bug'; title: string }[];
}

export function buildSummaryPrompt(data: SummaryData): AIMessage[] {
  const systemMessage: AIMessage = {
    role: 'system',
    content: `Você é um assistente de gestão de desenvolvimento de software.
Sua tarefa é gerar um resumo executivo claro e objetivo das atividades de desenvolvimento.
Escreva em português brasileiro, com tom profissional mas acessível.
Formate a resposta em Markdown com seções bem definidas.
Seja conciso e focado em resultados concretos.`,
  };

  const tasksText = data.tasks.length > 0
    ? data.tasks.map(t => {
        const proj = t.data.projeto ? ` (${t.data.projeto})` : '';
        const tags = t.data.tags?.length ? ` [${t.data.tags.join(', ')}]` : '';
        return `- ${t.id}: ${t.title}${proj}${tags}`;
      }).join('\n')
    : 'Nenhuma task registrada.';

  const bugsText = data.bugs.length > 0
    ? data.bugs.map(b => {
        const proj = b.data.projeto ? ` (${b.data.projeto})` : '';
        const sev = b.data.severity ? ` [${b.data.severity}]` : '';
        return `- ${b.id}: ${b.title}${proj}${sev}`;
      }).join('\n')
    : 'Nenhum bug registrado.';

  const dailyText = data.dailyEntries.length > 0
    ? data.dailyEntries.map(entry => {
        const items = entry.items.map(item => {
          const cat = item.category ? `[${item.category}] ` : '';
          const link = item.linkedId ? ` (${item.linkedId})` : '';
          const pend = item.isPending ? ' [PENDENTE]' : '';
          return `  • ${cat}${item.text}${link}${pend}`;
        }).join('\n');
        return `### ${entry.date}\n${items}`;
      }).join('\n\n')
    : 'Nenhuma entrada na daily.';

  const dedup = data.deduplicatedCount;
  const dedupText = `
- Tasks únicas: ${dedup.linkedTasks}
- Bugs únicos: ${dedup.linkedBugs}
- Atividades apenas na daily: ${dedup.dailyOnlyItems}
- Total de atividades únicas: ${dedup.totalUnique}
`.trim();

  const userMessage: AIMessage = {
    role: 'user',
    content: `Gere um resumo executivo das atividades do período: **${data.period}**
Desenvolvedor: ${data.userName}

## Tasks Concluídas (${data.tasks.length})
${tasksText}

## Bugs Corrigidos (${data.bugs.length})
${bugsText}

## Entradas na Daily
${dailyText}

## Métricas de Deduplicação
${dedupText}

---
Por favor, gere um resumo executivo com:
1. **Destaques do período** — principais entregas e conquistas
2. **Tasks e Bugs** — resumo das atividades por projeto (se houver)
3. **Pendências** — itens marcados como pendente
4. **Observações** — padrões, insights ou recomendações relevantes`,
  };

  return [systemMessage, userMessage];
}

export function buildDeduplicationPrompt(data: DeduplicationData): AIMessage[] {
  const systemMessage: AIMessage = {
    role: 'system',
    content: `Você é um assistente especializado em identificar correspondências entre textos.
Sua tarefa é analisar entradas de daily e tarefas/bugs, e identificar quais entradas da daily correspondem a qual task/bug.
Responda APENAS com JSON válido, sem texto adicional.`,
  };

  const dailyText = data.dailyItems.map((item, i) =>
    `${i}: "${item.text}" (${item.date})`
  ).join('\n');

  const entriesText = data.entries.map(e =>
    `${e.id} [${e.type}]: "${e.title}"`
  ).join('\n');

  const userMessage: AIMessage = {
    role: 'user',
    content: `Analise estas entradas da daily e identifique quais correspondem a qual task ou bug.

## Entradas da Daily:
${dailyText}

## Tasks e Bugs:
${entriesText}

Retorne JSON com este formato exato:
{
  "matches": [
    {
      "dailyIndex": 0,
      "entryId": "TASK-001",
      "confidence": 0.9,
      "reason": "texto similar"
    }
  ]
}

Inclua apenas matches com confidence >= 0.7.
Responda APENAS com o JSON, sem explicações adicionais.`,
  };

  return [systemMessage, userMessage];
}
