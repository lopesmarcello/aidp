# PRD --- AIDP (AI Daily Planner)

## 1. Visão Geral

**Nome do Projeto:** AIDP\
**Tipo:** Aplicação CLI interativa

**Objetivo:**\
Fornecer uma interface de terminal interativa para gerenciar tarefas
diárias (daily items) com organização por tags e experiência fluida em
tela cheia.

------------------------------------------------------------------------

## 2. Objetivos do Produto

### 2.1 Objetivos Principais

-   Melhorar a experiência da interface interativa no terminal.
-   Tornar o fluxo de criação de itens da daily mais flexível.
-   Garantir usabilidade consistente e fluida em ambiente CLI.

### 2.2 Objetivos Secundários

-   Aumentar a clareza visual.
-   Reduzir fricção na entrada de dados.
-   Melhorar organização via sistema de tags mais flexível.

------------------------------------------------------------------------

## 3. Escopo das Novas Implementações

## 3.1 Interface Interativa Fullscreen no Terminal

### 3.1.1 Problema Atual

A interface não ocupa toda a janela do terminal, o que pode: - Limitar a
experiência visual. - Gerar outputs misturados. - Dificultar leitura
após múltiplas interações.

### 3.1.2 Requisitos Funcionais

-   RF-01 --- A interface interativa deve ocupar 100% da janela do
    terminal.\
-   RF-02 --- A área de output deve ser separada da área de input.\
-   RF-03 --- O usuário deve conseguir navegar pelo histórico de outputs
    via scroll.\
-   RF-04 --- Alternativamente, deve existir modo onde os outputs
    aparecem um por vez (estilo step-by-step).

### 3.1.3 Requisitos de UX

Layout dividido em: - Header (nome do app / contexto atual) - Área
principal de output (scrollável) - Área fixa de input/comando na parte
inferior

O scroll deve: - Permitir navegação com teclas direcionais - Manter foco
no input quando necessário

O sistema deve adaptar-se dinamicamente ao resize do terminal.

### 3.1.4 Requisitos Não Funcionais

-   RNF-01 --- A UI deve reagir corretamente a redimensionamento do
    terminal.\
-   RNF-02 --- Não deve haver flickering excessivo.\
-   RNF-03 --- Deve manter performance fluida mesmo com histórico longo.

------------------------------------------------------------------------

## 3.2 Área de Output Scrollável ou Modo Sequencial

### Alternativa A --- Área Scrollável

-   Output acumulado em painel scrollável.
-   Navegação via ↑ ↓ e PgUp / PgDown.
-   Indicador visual de conteúdo adicional.

### Alternativa B --- Output Sequencial (One-at-a-time)

-   Cada mensagem substitui a anterior.
-   Ideal para fluxos guiados.
-   Pode ser configurável via flag:
    -   `--mode=scroll`
    -   `--mode=step`

### Critério de Aceite

-   O usuário consegue visualizar todo histórico ou navegar passo a
    passo.
-   Nenhum output é perdido.
-   O input permanece utilizável durante navegação.

------------------------------------------------------------------------

## 3.3 Entrada Customizada de Tag ao Criar Item da Daily

### 3.3.1 Problema Atual

A seleção de tag é limitada a opções predefinidas.

### 3.3.2 Nova Funcionalidade

Permitir que o usuário:

1.  Selecione uma tag existente\
    OU\
2.  Digite uma tag customizada

### 3.3.3 Requisitos Funcionais

-   RF-05 --- Exibir lista numerada de tags existentes + opção
    `[0] Criar nova tag`.\
-   RF-06 --- Ao criar nova tag:
    -   Solicitar input textual
    -   Validar entrada (não vazia)
    -   Persistir a tag
    -   Torná-la disponível nas próximas execuções\
-   RF-07 --- Impedir criação de tags duplicadas (case insensitive).

### Fluxo Esperado

    Selecione uma tag:

    [1] Work
    [2] Study
    [3] Health
    [0] Criar nova tag

    > 0

    Digite o nome da nova tag:
    > Backend

    Tag "Backend" criada com sucesso.
    Item salvo com tag: Backend

------------------------------------------------------------------------

## 4. Experiência do Usuário (UX)

### Princípios

-   Minimalista
-   Foco em produtividade
-   Feedback imediato
-   Zero ambiguidade

### Feedback Visual

-   Confirmação ao criar nova tag
-   Mensagem clara em caso de erro:
    -   Tag já existe
    -   Entrada inválida

------------------------------------------------------------------------

## 5. Requisitos Técnicos

### Estrutura

Separar camada de: - Renderização UI - Estado da aplicação -
Persistência (dados de daily + tags)

### Persistência de Tags

-   Armazenamento em arquivo local (ex: JSON) ou estrutura já existente
-   Carregamento no boot da aplicação

------------------------------------------------------------------------

## 6. Critérios de Aceite

### Interface

-   [ ] Terminal ocupa 100% da janela\
-   [ ] Área de output scrollável funcional\
-   [ ] Alternativamente, modo sequencial funcional\
-   [ ] Resize do terminal não quebra layout

### Tags

-   [ ] Usuário pode criar nova tag\
-   [ ] Tag criada aparece nas próximas execuções\
-   [ ] Não permite duplicação\
-   [ ] Fluxo não trava se usuário cancelar

------------------------------------------------------------------------

## 7. Métricas de Sucesso

-   Redução de fricção na criação de tarefas
-   Maior organização por tags
-   Experiência CLI mais profissional
-   Zero bugs críticos relacionados a resize

------------------------------------------------------------------------

## 8. Riscos

-   Complexidade maior ao implementar UI fullscreen
-   Gestão de estado inconsistente sem arquitetura clara
-   Necessidade de biblioteca robusta para TUI

------------------------------------------------------------------------

## 9. Roadmap Sugerido

### Fase 1

-   Implementar layout fullscreen básico
-   Separação visual de input/output

### Fase 2

-   Implementar scroll ou modo step
-   Ajustar resize

### Fase 3

-   Implementar criação de tag customizada
-   Persistência e validação
