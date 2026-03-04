# aidp — AI-powered Individual Development Process

A terminal CLI for developers who want to track their work and generate AI-powered summaries — without leaving the command line.

## What it does

`aidp` helps you build a personal log of your development activity:

- **Daily entries** — record what you worked on each day
- **Tasks** — log completed tasks with project and tag metadata
- **Bugs** — track fixed bugs with severity levels
- **Status dashboard** — quick overview of the current month
- **AI summaries** — generate intelligent weekly/monthly/yearly summaries using Claude, GPT, or Groq
- **Search** — full-text search across all your entries
- **Linking** — connect daily entries to specific tasks or bugs

Run `aidp` with no arguments to enter interactive mode.

## Commands

```
aidp                          Interactive mode
aidp init [dir]               Initialize project structure
aidp dailyadd <text>          Add a daily entry
aidp daily [--mes N] [--ano N] Show daily log
aidp taskadd <desc>           Log a completed task
aidp tasks [--projeto X]      List tasks
aidp bugadd <desc>            Log a fixed bug
aidp bugs [--severity X]      List bugs
aidp status                   Dashboard for current month
aidp search <term>            Search all entries
aidp summary                  AI summary for current month
aidp summaryby <week|month|year> [ref]  AI summary by period
aidp link <TASK-001|BUG-003>  Link a daily entry to a task/bug
```

## Setup

Requires Node.js 18+.

```bash
# Install dependencies
npm install

# Build
npm run build

# Run locally
npm start
# or
node dist/index.js
```

## Configuration

On first `aidp init`, a `.aidp/config.toml` is created in your project directory. Set your AI provider API key there (supports Anthropic Claude, OpenAI, and Groq).

## License

MIT
