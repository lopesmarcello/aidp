#!/usr/bin/env node
import { Command } from 'commander';
import { initCommand } from './cli/commands/init.js';
import { dailyAddCommand, dailyCommand } from './cli/commands/daily.js';
import { taskAddCommand, tasksCommand } from './cli/commands/tasks.js';
import { bugAddCommand, bugsCommand } from './cli/commands/bugs.js';
import { statusCommand } from './cli/commands/status.js';
import { searchCommand } from './cli/commands/search.js';
import { summaryCommand, summaryByCommand } from './cli/commands/summary.js';
import { linkCommand } from './cli/commands/link.js';
import { startInteractiveSession } from './cli/interactive.js';
// ─── Interactive Mode ──────────────────────────────────────
// Enter interactive mode when no subcommand args are present (only optional --mode=<value>)
const nonModeArgs = process.argv.slice(2).filter(a => !a.startsWith('--mode='));
if (nonModeArgs.length === 0) {
    const modeArg = process.argv.slice(2).find(a => a.startsWith('--mode='));
    const mode = modeArg ? modeArg.split('=')[1] : 'default';
    startInteractiveSession(mode === 'step' ? 'step' : 'default').catch((err) => {
        console.error(err);
        process.exit(1);
    });
}
else {
    const program = new Command();
    program
        .name('aidp')
        .description('AI-powered Individual Development Process CLI')
        .version('0.1.0');
    // ─── Init ─────────────────────────────────────────────────
    program
        .command('init')
        .description('Inicializa estrutura do projeto aidp')
        .argument('[dir]', 'Diretório alvo (padrão: atual)')
        .action(initCommand);
    // ─── Daily ────────────────────────────────────────────────
    program
        .command('dailyadd')
        .description('Adiciona entrada à daily do mês atual')
        .argument('<texto>', 'Descrição da atividade')
        .action(dailyAddCommand);
    program
        .command('daily')
        .description('Mostra a daily do mês atual')
        .option('--mes <numero>', 'Mês (1-12)')
        .option('--ano <numero>', 'Ano')
        .action(dailyCommand);
    // ─── Tasks ────────────────────────────────────────────────
    program
        .command('taskadd')
        .description('Registra uma task concluída')
        .argument('<descricao>', 'Descrição da task')
        .option('--projeto <nome>', 'Nome do projeto')
        .option('--tags <tags>', 'Tags separadas por vírgula')
        .action(taskAddCommand);
    program
        .command('tasks')
        .description('Lista tasks concluídas')
        .option('--mes <numero>', 'Mês (1-12)')
        .option('--ano <numero>', 'Ano')
        .option('--projeto <nome>', 'Filtrar por projeto')
        .option('--all', 'Mostrar todas do ano')
        .action(tasksCommand);
    // ─── Bugs ─────────────────────────────────────────────────
    program
        .command('bugadd')
        .description('Registra um bug corrigido')
        .argument('<descricao>', 'Descrição do bug')
        .option('--projeto <nome>', 'Nome do projeto')
        .option('--severity <nivel>', 'Severidade: baixa, media, alta, critica')
        .option('--tags <tags>', 'Tags separadas por vírgula')
        .action(bugAddCommand);
    program
        .command('bugs')
        .description('Lista bugs corrigidos')
        .option('--mes <numero>', 'Mês (1-12)')
        .option('--ano <numero>', 'Ano')
        .option('--projeto <nome>', 'Filtrar por projeto')
        .option('--all', 'Mostrar todos do ano')
        .action(bugsCommand);
    // ─── Status ───────────────────────────────────────────────
    program
        .command('status')
        .description('Dashboard rápido do mês atual')
        .action(statusCommand);
    // ─── Search ───────────────────────────────────────────────
    program
        .command('search')
        .description('Busca em todos os arquivos')
        .argument('<termo>', 'Termo de busca')
        .action(searchCommand);
    // ─── Summary ──────────────────────────────────────────────
    program
        .command('summary')
        .description('Gera resumo inteligente do mês com IA')
        .option('--mes <numero>', 'Mês (1-12)')
        .option('--ano <numero>', 'Ano')
        .action(summaryCommand);
    program
        .command('summaryby')
        .description('Gera resumo por período: week, month, year')
        .argument('<tipo>', 'Tipo: week | month | year')
        .argument('[referencia]', 'Referência de data (ex: 2026-03-01, 2026-02, 2025)')
        .action(summaryByCommand);
    // ─── Link ─────────────────────────────────────────────────
    program
        .command('link')
        .description('Vincula uma entrada da daily a uma task ou bug')
        .argument('<id>', 'ID da task ou bug (ex: TASK-001, BUG-003)')
        .action(linkCommand);
    // ─── Parse & Run ──────────────────────────────────────────
    program.parse();
}
//# sourceMappingURL=index.js.map