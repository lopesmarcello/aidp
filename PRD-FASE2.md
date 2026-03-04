# PRD — Fase 2: Inteligência (aidp-cli)

**Versão:** 0.2.0
**Data:** 04/03/2026
**Status:** Aprovado para desenvolvimento

---

## 1. Contexto

A Fase 1 entregou a fundação do aidp-cli: estrutura de pastas, CLI com comandos CRUD (dailyadd, daily, taskadd, tasks, bugadd, bugs, status, search), FileManager, Indexer e config loader. Todos os dados são persistidos como arquivos `.md` com frontmatter YAML.

A Fase 2 adiciona a camada de inteligência: integração com múltiplos providers de IA para gerar resumos, deduplicar atividades automaticamente e fornecer insights sobre produtividade.

## 2. Objetivos

**O2.1** — O usuário consegue gerar resumos inteligentes das suas atividades com um único comando (`aidp summary` / `aidp summaryby`), prontos para enviar à gestão.

**O2.2** — O sistema detecta automaticamente atividades duplicadas entre dailys e tasks/bugs, contabilizando cada atividade apenas uma vez.

**O2.3** — O usuário pode configurar qualquer provider de IA (Anthropic, OpenAI, Groq, Ollama) ou usar um fallback gratuito, sem fricção.

**O2.4** — O custo de tokens é minimizado: resumos usam apenas o contexto necessário, com batching inteligente de conteúdo.

## 3. Escopo

### 3.1 Dentro do escopo (Fase 2)

- Abstração de provider de IA com interface unificada
- Implementação de 4 providers: Anthropic, OpenAI, Groq, Ollama
- Fallback automático: se o provider principal falhar, usa o fallback configurado
- Comando `aidp summary` — resumo geral do mês atual
- Comando `aidp summaryby week|month|year [data]` — resumo por período
- Deduplicação inteligente por IA (match semântico entre daily e tasks/bugs)
- Comando `aidp link TASK-001` — vinculação manual entre daily e task/bug
- Templates de prompt otimizados para cada operação
- Gestão de tokens: limitar contexto enviado à IA
- Testes manuais end-to-end documentados

### 3.2 Fora do escopo (Fase 3)

- Exportação PDF/HTML
- Wizard interativo de configuração (`aidp config`)
- UI avançada com Ink (React no terminal)
- Streaming de resposta da IA no terminal
- Testes automatizados (unit/integration)

## 4. Arquitetura Técnica

### 4.1 Novos arquivos a criar

```
src/ai/
├── provider.ts           # Interface AIProvider + factory function
├── anthropic.ts          # Implementação Anthropic (SDK @anthropic-ai/sdk)
├── openai.ts             # Implementação OpenAI (SDK openai)
├── groq.ts               # Implementação Groq (SDK groq-sdk)
├── ollama.ts             # Implementação Ollama (fetch HTTP direto)
├── prompts.ts            # Templates de prompt para summary e deduplicação
└── tokenEstimator.ts     # Estimativa simples de tokens para limitar contexto

src/cli/commands/
├── summary.ts            # NOVO — comando /summary e /summaryby
└── link.ts               # NOVO — comando /link para vinculação manual
```

### 4.2 Arquivos a modificar

```
src/core/indexer.ts       # Adicionar deduplicação por IA
src/core/fileManager.ts   # Adicionar método para ler tudo de um período
src/config/defaults.ts    # Adicionar tipos para AI response
src/index.ts              # Registrar novos comandos
package.json              # Adicionar dependências dos SDKs
```

### 4.3 Novas dependências

```json
{
  "@anthropic-ai/sdk": "^0.30.0",
  "openai": "^4.60.0",
  "groq-sdk": "^0.8.0"
}
```

Ollama não precisa de SDK — usa fetch HTTP direto para `http://localhost:11434/api/chat`.

## 5. Especificação da Interface AIProvider

```typescript
// src/ai/provider.ts

export interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AIResponse {
  text: string;
  provider: string;
  model: string;
  tokensUsed?: number;
}

export interface AIProvider {
  name: string;
  isAvailable(): Promise<boolean>;
  complete(messages: AIMessage[], options?: {
    temperature?: number;
    maxTokens?: number;
  }): Promise<AIResponse>;
}

export function createProvider(config: AidpConfig): AIProvider;
export function createFallbackChain(config: AidpConfig): AIProvider[];
```

### 5.1 Factory com fallback

A função `createProvider` lê o `config.toml` e instancia o provider correto. Se o provider principal não estiver disponível (sem API key, Ollama offline), tenta o fallback automaticamente.

```typescript
export async function getAvailableProvider(config: AidpConfig): Promise<AIProvider> {
  const primary = createProvider(config);
  if (await primary.isAvailable()) return primary;

  const fallback = createFallbackProvider(config);
  if (await fallback.isAvailable()) return fallback;

  throw new Error('Nenhum provider de IA disponível. Configure em .aidp/config.toml');
}
```

### 5.2 Verificação de disponibilidade

Cada provider implementa `isAvailable()`:

| Provider | Critério |
|----------|----------|
| Anthropic | `ANTHROPIC_API_KEY` definida no env |
| OpenAI | `OPENAI_API_KEY` definida no env |
| Groq | `GROQ_API_KEY` definida no env |
| Ollama | `GET http://localhost:11434/api/tags` responde 200 |

## 6. Especificação dos Comandos

### 6.1 `aidp summary`

**Comportamento:**

1. Coleta todas as dailys do mês atual
2. Coleta todas as tasks e bugs do mês atual
3. Executa deduplicação (seção 7)
4. Monta o contexto com atividades únicas
5. Envia à IA com prompt de summary
6. Exibe resultado formatado no terminal
7. Salva em `reports/2026/03-marco.md`

**Output esperado:**

```
▸ Resumo — Março 2026

  ◦ Gerado por Claude Sonnet 4.5 via Anthropic

  ## Semana 1 (01/03 — 07/03)
  - Onboarding completo: RH, gestão, acessos (VPN, Azure, JIRA, Wiki)
  - Passagem de conhecimento sobre MFEs do projeto Vivo Penhora
  - Início dos alinhamentos sobre Tema Penhora e processos de IA

  ## Semana 2 (08/03 — 14/03)
  ...

  ## Métricas
  - 15 atividades realizadas
  - 3 tasks concluídas
  - 2 bugs corrigidos
  - 1 item pendente

  → Salvo em reports/2026/03-marco.md
```

**CLI:**

```bash
aidp summary                    # mês atual
aidp summary --mes 2 --ano 2026 # mês específico
```

### 6.2 `aidp summaryby`

**Comportamento:**

Gera resumo filtrado por período. Usa a mesma pipeline do `summary`, mas com escopo diferente.

**CLI:**

```bash
aidp summaryby week                # semana atual
aidp summaryby week 2026-03-01     # semana que contém esta data
aidp summaryby month               # equivalente a aidp summary
aidp summaryby month 2026-02       # fevereiro 2026
aidp summaryby year                # ano inteiro
aidp summaryby year 2025           # ano específico
```

**Regras por período:**

| Período | Dados coletados | Relatório salvo em |
|---------|----------------|-------------------|
| week | Dailys da semana (seg-dom) + tasks/bugs da semana | `reports/2026/semana-NN.md` |
| month | Tudo do mês | `reports/2026/03-marco.md` |
| year | Tudo do ano | `reports/2026/anual.md` |

### 6.3 `aidp link`

**Comportamento:**

Vincula manualmente uma menção na daily a uma task/bug existente, inserindo `{TASK-001}` no texto da daily.

**CLI:**

```bash
aidp link TASK-001     # Mostra entradas da daily sem vínculo e pergunta qual vincular
aidp link BUG-003      # Mesmo para bugs
```

**Fluxo interativo:**

```
▸ Vincular BUG-003 — "Fix timeout na API de pagamentos"

  Entradas sem vínculo na daily de março:
  1. [04/03] Corrigi bug de timeout na rota de pagamentos
  2. [04/03] Revisei PR do colega
  3. [03/03] Acessos e clones dos repositórios

  Qual entrada vincular? (número ou 'n' para cancelar): 1

  ✓ Vinculado: "Corrigi bug de timeout..." → {BUG-003}
```

## 7. Especificação da Deduplicação

### 7.1 Fluxo de deduplicação

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐
│ Match        │ ──▶ │ Match por    │ ──▶ │ Match por IA │
│ explícito    │     │ palavras     │     │ (semântico)  │
│ {TASK-001}   │     │ chave        │     │              │
└─────────────┘     └──────────────┘     └──────────────┘
     ↓                    ↓                     ↓
  vinculado          candidatos          confirmação
  (100% certo)       (alta prob.)        (IA decide)
```

### 7.2 Camada 1 — Match explícito

Já implementado na Fase 1. Referências `{TASK-001}` na daily são links diretos.

### 7.3 Camada 2 — Match por palavras-chave

Antes de chamar a IA (que custa tokens), fazer um pré-filtro por similaridade textual simples:

```typescript
function findCandidates(dailyItem: string, entries: IndexEntry[]): IndexEntry[] {
  const words = extractKeywords(dailyItem); // remove stopwords, normaliza
  return entries.filter(entry => {
    const entryWords = extractKeywords(entry.title);
    const overlap = words.filter(w => entryWords.includes(w));
    return overlap.length / Math.max(words.length, entryWords.length) > 0.3;
  });
}
```

Se o match por palavras-chave tem score > 0.7, vincular automaticamente sem chamar IA. Se entre 0.3 e 0.7, enviar candidatos para a IA confirmar.

### 7.4 Camada 3 — Match por IA

Para candidatos incertos, enviar à IA um prompt compacto:

```
Analise se estas atividades da daily se referem às mesmas tasks/bugs listados.
Responda APENAS com JSON.

Daily entries (sem vínculo):
1. "Corrigi bug de timeout na rota de pagamentos"
2. "Revisei PR do colega sobre autenticação"

Tasks/Bugs registrados:
- BUG-001: "Fix timeout na API de pagamentos" (projeto1, severity alta)
- TASK-003: "Code review módulo auth" (projeto2)

Responda:
{"matches": [{"daily_index": 1, "id": "BUG-001", "confidence": 0.95}, ...]}
```

### 7.5 Cache de deduplicação

Resultados confirmados são salvos no `index.json` para não reprocessar. O cache é invalidado quando:
- Um novo arquivo é adicionado em tasks/ ou bugs/
- A daily é editada manualmente
- O usuário roda `aidp link` manualmente

## 8. Templates de Prompt

### 8.1 Prompt de Summary

```typescript
// src/ai/prompts.ts

export function buildSummaryPrompt(data: {
  period: string;
  userName: string;
  dailyContent: string;
  tasks: string;
  bugs: string;
  deduplicatedCount: { tasks: number; bugs: number; activities: number };
}): AIMessage[] {
  return [
    {
      role: 'system',
      content: `Você é um assistente que gera resumos profissionais de atividades de desenvolvimento de software.
Idioma: português brasileiro.
Tom: profissional mas conciso, adequado para enviar à gestão.
Formato: organize por semanas (se mensal) ou por dias (se semanal).
Inclua uma seção final "Métricas" com contagens.
Não invente atividades — use apenas o que foi fornecido.
Se houver itens pendentes (marcados com "pendente:"), liste-os separadamente.`
    },
    {
      role: 'user',
      content: `Gere um resumo das atividades de ${data.userName} para o período: ${data.period}.

=== DAILY ===
${data.dailyContent}

=== TASKS CONCLUÍDAS ===
${data.tasks}

=== BUGS CORRIGIDOS ===
${data.bugs}

=== MÉTRICAS (deduplicadas) ===
- Atividades únicas: ${data.deduplicatedCount.activities}
- Tasks: ${data.deduplicatedCount.tasks}
- Bugs: ${data.deduplicatedCount.bugs}

Gere o resumo em markdown.`
    }
  ];
}
```

### 8.2 Prompt de Deduplicação

```typescript
export function buildDeduplicationPrompt(data: {
  dailyItems: { index: number; text: string }[];
  entries: { id: string; title: string; type: string }[];
}): AIMessage[] {
  return [
    {
      role: 'system',
      content: `Você analisa se entradas de daily se referem às mesmas atividades já registradas como tasks ou bugs.
Responda APENAS com JSON válido, sem markdown ou texto adicional.
Formato: {"matches": [{"daily_index": N, "id": "TASK-NNN", "confidence": 0.0-1.0}]}
Só inclua matches com confidence >= 0.7.
Se nenhuma entrada tem match, retorne: {"matches": []}`
    },
    {
      role: 'user',
      content: `Daily entries:\n${data.dailyItems.map(d => `${d.index}. "${d.text}"`).join('\n')}

Tasks/Bugs registrados:\n${data.entries.map(e => `- ${e.id}: "${e.title}" (${e.type})`).join('\n')}`
    }
  ];
}
```

## 9. Gestão de Tokens

### 9.1 Estimativa

Usar estimativa simples (1 token ≈ 4 chars em português):

```typescript
// src/ai/tokenEstimator.ts
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}
```

### 9.2 Limites por operação

| Operação | Max tokens input | Max tokens output |
|----------|-----------------|------------------|
| Summary (mês) | 8.000 | 2.000 |
| Summary (ano) | 16.000 | 4.000 |
| Deduplicação | 2.000 | 500 |

### 9.3 Estratégia de truncamento

Se o conteúdo exceder o limite:
1. Priorizar tasks e bugs (são mais estruturados)
2. Para dailys, enviar apenas as entradas (sem headers repetitivos)
3. Se ainda exceder, dividir em chunks e fazer múltiplas chamadas, depois consolidar

## 10. Tratamento de Erros

| Cenário | Comportamento |
|---------|---------------|
| Sem API key configurada | Mensagem clara indicando como configurar em `.aidp/config.toml` e `.aidp/.env` |
| API key inválida (401) | "API key inválida para {provider}. Verifique em .aidp/.env" |
| Rate limit (429) | "Rate limit atingido. Aguarde alguns segundos e tente novamente." |
| Ollama offline | "Ollama não está rodando. Inicie com `ollama serve`" |
| Timeout (>30s) | "Timeout na resposta da IA. Tente novamente ou use um modelo menor." |
| Fallback ativado | "⚠ Provider principal indisponível. Usando {fallback} como alternativa." |
| Resposta JSON inválida (dedup) | Tentar reparse, se falhar, logar erro e pular deduplicação por IA |
| Sem dados no período | "Nenhuma atividade encontrada para o período. Nada a resumir." |

Todos os erros usam `ui.err()` e `ui.info()` para manter consistência visual.

## 11. Fluxo Completo — Summary

```
Usuário roda: aidp summary

1. Carregar config (.aidp/config.toml + .env)
2. Verificar provider disponível (primary → fallback)
3. Coletar dados do mês atual:
   a. fileManager.readDaily(year, month)
   b. fileManager.readTasks(year, month)
   c. fileManager.readBugs(year, month)
4. Se sem dados → mostrar mensagem e sair
5. Deduplicação:
   a. Camada 1: extrair {IDs} explícitos das dailys
   b. Camada 2: match por palavras-chave nos itens restantes
   c. Camada 3: enviar candidatos incertos à IA
   d. Salvar resultados no index.json
6. Montar prompt com dados deduplicados
7. Estimar tokens, truncar se necessário
8. Chamar IA com spinner no terminal
9. Exibir resultado formatado
10. Salvar em reports/2026/03-marco.md
11. Mostrar caminho do arquivo salvo
```

## 12. Configuração Necessária

O `config.toml` já suporta tudo que a Fase 2 precisa:

```toml
[ai]
provider = "anthropic"
model = "claude-sonnet-4-20250514"

[ai.fallback]
provider = "groq"
model = "llama-3.1-8b-instant"

[ai.providers.anthropic]
api_key_env = "ANTHROPIC_API_KEY"

[ai.providers.openai]
api_key_env = "OPENAI_API_KEY"

[ai.providers.groq]
api_key_env = "GROQ_API_KEY"

[ai.providers.ollama]
base_url = "http://localhost:11434"
model = "llama3.1"
```

E o `.env`:

```
ANTHROPIC_API_KEY=sk-ant-...
GROQ_API_KEY=gsk_...
```

## 13. Critérios de Aceite

- [ ] `aidp summary` gera resumo do mês atual usando IA configurada
- [ ] `aidp summaryby week` gera resumo da semana atual
- [ ] `aidp summaryby month 2026-02` gera resumo de um mês específico
- [ ] `aidp summaryby year` gera resumo do ano inteiro
- [ ] Resumo é salvo automaticamente em `reports/`
- [ ] Deduplicação explícita (`{TASK-001}`) funciona corretamente
- [ ] Deduplicação por palavras-chave filtra candidatos antes da IA
- [ ] Deduplicação por IA confirma matches semânticos com confidence >= 0.7
- [ ] `aidp link TASK-001` vincula interativamente daily a task/bug
- [ ] Provider Anthropic funciona com API key válida
- [ ] Provider OpenAI funciona com API key válida
- [ ] Provider Groq funciona com API key válida
- [ ] Provider Ollama funciona com servidor local rodando
- [ ] Fallback automático ativa quando provider principal está indisponível
- [ ] Mensagens de erro são claras e indicam ação corretiva
- [ ] Spinner no terminal durante chamadas à IA
- [ ] Atividades duplicadas são contadas apenas uma vez no resumo e métricas
- [ ] Resumo respeita limites de tokens configurados
- [ ] Cache de deduplicação persiste em `.aidp/cache/index.json`

## 14. Ordem de Implementação Sugerida

**Sprint 1 — Provider abstraction:**
1. `src/ai/provider.ts` — interface + factory
2. `src/ai/groq.ts` — começar pelo Groq (gratuito, bom pra testar)
3. `src/ai/ollama.ts` — alternativa local
4. `src/ai/anthropic.ts`
5. `src/ai/openai.ts`
6. Testar `isAvailable()` e fallback chain

**Sprint 2 — Summary:**
7. `src/ai/prompts.ts` — templates de prompt
8. `src/ai/tokenEstimator.ts`
9. `src/cli/commands/summary.ts` — comando summary básico (sem deduplicação IA)
10. Registrar comandos em `index.ts`
11. Testar summary end-to-end com dados reais

**Sprint 3 — Deduplicação + Link:**
12. Atualizar `src/core/indexer.ts` — adicionar match por palavras-chave
13. Adicionar match por IA ao indexer
14. Integrar deduplicação no pipeline de summary
15. `src/cli/commands/link.ts` — comando link interativo
16. Testar deduplicação com cenários de duplicata

**Sprint 4 — Polish:**
17. Refinar prompts com base nos resultados
18. Adicionar summaryby com filtro por semana/mês/ano
19. Tratamento de erros robusto em todos os cenários
20. Documentar testes manuais realizados
