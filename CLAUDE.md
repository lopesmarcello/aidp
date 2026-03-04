# AIDP-CLI — AI-powered Individual Development Process

## O que é
CLI estilizada para rastreamento de métricas pessoais de desenvolvimento: dailys, tasks concluídas e bugs corrigidos. Gera relatórios inteligentes com IA para gestão e acompanhamento pessoal.

## Stack
- **Runtime**: Node.js 22+ com TypeScript (ESM)
- **CLI Framework**: Commander.js
- **UI Terminal**: chalk, boxen, cli-table3, ora
- **Markdown**: gray-matter (frontmatter YAML), marked
- **Config**: toml (parse), dotenv (env vars)
- **Search**: glob (file scanning)

## Estrutura do Projeto

```
aidp-cli/
├── src/
│   ├── index.ts                    # Entry point — Commander CLI setup
│   ├── cli/
│   │   ├── ui.ts                   # Styled output helpers (cores, tabelas, badges)
│   │   └── commands/
│   │       ├── init.ts             # `aidp init` — cria estrutura de pastas
│   │       ├── daily.ts            # `aidp daily` e `aidp dailyadd`
│   │       ├── tasks.ts            # `aidp tasks` e `aidp taskadd`
│   │       ├── bugs.ts             # `aidp bugs` e `aidp bugadd`
│   │       ├── status.ts           # `aidp status` — dashboard rápido
│   │       └── search.ts           # `aidp search` — busca textual
│   ├── core/
│   │   ├── fileManager.ts          # CRUD de arquivos .md (daily, task, bug)
│   │   └── indexer.ts              # Índice de deduplicação (cache JSON)
│   ├── config/
│   │   ├── defaults.ts             # Types, interfaces, constantes, helpers de data
│   │   └── loader.ts               # Carrega config.toml + .env, encontra project root
│   └── ai/                         # (Fase 2) Providers de IA
├── package.json
├── tsconfig.json
└── CLAUDE.md                       # Este arquivo
```

## Workspace do Usuário (gerado por `aidp init`)

```
projeto/
├── .aidp/
│   ├── config.toml                 # Configurações do usuário
│   ├── .env                        # API keys (no .gitignore)
│   └── cache/
│       └── index.json              # Cache de deduplicação
├── dailys/2026/
│   └── 03-marco.md                 # Um arquivo por mês
├── tasks/2026/03-marco/
│   └── TASK-001.md                 # Uma task por arquivo, com frontmatter
├── bugs/2026/03-marco/
│   └── BUG-001.md                  # Um bug por arquivo, com frontmatter
├── reports/2026/                   # Relatórios gerados (Fase 3)
└── .gitignore
```

## Comandos Implementados (Fase 1)

| Comando | Exemplo |
|---------|---------|
| `aidp init [dir]` | `aidp init .` |
| `aidp dailyadd <texto>` | `aidp dailyadd "[infra] Hosts config // esteira2"` |
| `aidp daily [--mes N] [--ano N]` | `aidp daily --mes 2` |
| `aidp taskadd <desc> [--projeto X] [--tags a,b]` | `aidp taskadd "Passagem de conhecimento MFE" --projeto vivo-penhora` |
| `aidp tasks [--mes N] [--projeto X] [--all]` | `aidp tasks --all` |
| `aidp bugadd <desc> [--projeto X] [--severity S]` | `aidp bugadd "Fix timeout API" --severity alta --projeto projeto1` |
| `aidp bugs [--mes N] [--projeto X] [--all]` | `aidp bugs --projeto projeto1` |
| `aidp status` | `aidp status` |
| `aidp search <termo>` | `aidp search "VPN"` |

## Convenções de Código

- **Idioma**: UI e mensagens em PT-BR. Código (variáveis, funções, comentários técnicos) em inglês.
- **Módulo**: ESM (`"type": "module"` no package.json). Imports usam extensão `.js`.
- **Padrão de erro**: Nunca lançar exceções não tratadas. Mostrar mensagem amigável com `ui.err()` e sugerir próximo passo com `ui.info()`.
- **Paths**: Sempre usar `path.join()`. Nunca concatenar strings pra paths.
- **Frontmatter**: Tasks e bugs usam frontmatter YAML via gray-matter. Campos obrigatórios: `id`, `data`.
- **IDs**: Formato `PREFIX-NNN` (ex: TASK-001, BUG-042). Auto-incremento por pasta.
- **Datas**: `DD/MM/YY` nos headers de daily. ISO nos frontmatters quando necessário.

## Lógica de Deduplicação

O sistema evita contar a mesma atividade duas vezes quando ela aparece na daily E como arquivo em tasks/ ou bugs/:

1. **Link explícito**: Na daily, `{TASK-001}` referencia uma task existente → contada uma vez.
2. **Link por IA** (Fase 2): Texto similar na daily e em task/bug → IA sugere vínculo.
3. **Índice**: `indexer.ts` varre tudo e mantém mapa ID→arquivo+menções em `.aidp/cache/index.json`.
4. **No summary**: Atividades vinculadas usam a fonte mais rica (arquivo dedicado) como referência.

## Roadmap

### Fase 1 ✅ — Fundação
- CLI com todos os comandos CRUD básicos
- FileManager, Indexer, UI estilizada
- Config loader (TOML + .env)

### Fase 2 — Inteligência (PRÓXIMO)
- `src/ai/provider.ts` — Interface abstrata de IA
- `src/ai/anthropic.ts`, `openai.ts`, `groq.ts`, `ollama.ts` — Implementações
- `src/ai/prompts.ts` — Templates de prompt pra cada operação
- Comandos `aidp summary` e `aidp summaryby` usando IA pra gerar resumos
- Deduplicação inteligente por similaridade de texto via IA
- Fallback automático: provider principal → fallback gratuito

### Fase 3 — Exportação e Polish
- `aidp export pdf|html [período]` — Relatórios exportáveis
- `src/export/` — Templates HTML, geração PDF
- `aidp config` — Wizard interativo de configuração
- UI melhorada com Ink (React pro terminal)

## Como Rodar

```bash
npm install
npx tsx src/index.ts init          # inicializa projeto
npx tsx src/index.ts dailyadd "Minha primeira atividade"
npx tsx src/index.ts daily
npx tsx src/index.ts status
```

Ou após build:
```bash
npm run build
node dist/index.js init
```

## Decisões de Design

- **Arquivos .md editáveis**: O usuário pode editar diretamente os arquivos com qualquer editor. A CLI é um facilitador, não um gatekeeper.
- **Sem banco de dados**: Tudo são arquivos markdown + um JSON de cache. Versionável com git.
- **Config.toml sobre .json**: Mais legível e comentável pra configuração humana.
- **API keys em .env**: Nunca no config.toml. Sempre no .gitignore.
- **IDs sequenciais por pasta/mês**: Simples, previsível, sem colisão.
