import readline from 'readline';
import chalk from 'chalk';
import inquirer from 'inquirer';
import { ui } from './ui.js';
import { getCurrentDate } from '../config/defaults.js';
import { dailyCommand, dailyAddCommand } from './commands/daily.js';
import { tasksCommand, taskAddCommand } from './commands/tasks.js';
import { bugsCommand, bugAddCommand } from './commands/bugs.js';
import { statusCommand } from './commands/status.js';
import { searchCommand } from './commands/search.js';
import { summaryCommand, summaryByCommand } from './commands/summary.js';
import { FileManager } from '../core/fileManager.js';
import { findProjectRoot } from '../config/loader.js';
import { getRecentProjects, getRecentTags, recordProject, recordTags } from '../core/history.js';
import { getCustomTags, addCustomTag } from '../core/tags.js';
const VERSION = '0.1.0';
let sessionMode = 'default';
function renderHeader() {
    const termWidth = Math.max(process.stdout.columns || 80, 40);
    const date = getCurrentDate();
    const dateStr = `${String(date.day).padStart(2, '0')}/${String(date.month).padStart(2, '0')}/${date.year}`;
    const innerWidth = termWidth - 2; // space for │ on each side
    const hLine = '─'.repeat(innerWidth);
    // Row 1: "  aidp — Individual Dev Process"
    const r1VisibleLen = '  aidp — Individual Dev Process'.length;
    const r1Pad = ' '.repeat(Math.max(0, innerWidth - r1VisibleLen));
    // Row 2: "  v{VERSION}  {dateStr}"
    const r2Visible = `  v${VERSION}  ${dateStr}`;
    const r2Pad = ' '.repeat(Math.max(0, innerWidth - r2Visible.length));
    console.log();
    console.log(chalk.hex('#7C3AED').bold('╭' + hLine + '╮'));
    console.log(chalk.hex('#7C3AED').bold('│') +
        chalk.bold('  aidp') +
        chalk.gray(' — Individual Dev Process') +
        r1Pad +
        chalk.hex('#7C3AED').bold('│'));
    console.log(chalk.hex('#7C3AED').bold('│') +
        chalk.gray(`  v${VERSION}  `) +
        chalk.hex('#06B6D4')(dateStr) +
        r2Pad +
        chalk.hex('#7C3AED').bold('│'));
    console.log(chalk.hex('#7C3AED').bold('╰' + hLine + '╯'));
    console.log();
    console.log(ui.info('Sessão interativa iniciada. Digite /help para ver os comandos disponíveis.'));
    console.log(ui.info('Digite /exit para sair.'));
    console.log();
}
/**
 * Parse a command line string into tokens, respecting quoted strings.
 * e.g. `/search "foo bar"` => ['/search', 'foo bar']
 */
function tokenize(input) {
    const tokens = [];
    let current = '';
    let inQuote = false;
    let quoteChar = '';
    for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (inQuote) {
            if (ch === quoteChar) {
                inQuote = false;
            }
            else {
                current += ch;
            }
        }
        else if (ch === '"' || ch === "'") {
            inQuote = true;
            quoteChar = ch;
        }
        else if (ch === ' ' || ch === '\t') {
            if (current.length > 0) {
                tokens.push(current);
                current = '';
            }
        }
        else {
            current += ch;
        }
    }
    if (current.length > 0)
        tokens.push(current);
    return tokens;
}
/**
 * Parse flag-style args from a token array.
 * Returns a map of flag -> value (or 'true' for boolean flags).
 * Positional args are stored under key '_'.
 */
function parseArgs(tokens) {
    const result = { _: '' };
    const positional = [];
    let i = 0;
    while (i < tokens.length) {
        const tok = tokens[i];
        if (tok.startsWith('--')) {
            const flag = tok.slice(2);
            if (i + 1 < tokens.length && !tokens[i + 1].startsWith('--')) {
                result[flag] = tokens[i + 1];
                i += 2;
            }
            else {
                result[flag] = 'true';
                i += 1;
            }
        }
        else {
            positional.push(tok);
            i += 1;
        }
    }
    result['_'] = positional.join(' ');
    return result;
}
const COMMANDS = {
    '/daily': {
        usage: '/daily [--mes N] [--ano YYYY]',
        description: 'Exibe entradas do diário de desenvolvimento',
        flags: '--mes N (mês), --ano YYYY (ano)',
        examples: ['/daily', '/daily --mes 2', '/daily --mes 2 --ano 2025'],
    },
    '/tasks': {
        usage: '/tasks [--all] [--projeto X] [--mes N] [--ano YYYY]',
        description: 'Lista tasks registradas',
        flags: '--all (todas), --projeto X (filtrar projeto)',
        examples: ['/tasks', '/tasks --all', '/tasks --projeto meu-app'],
    },
    '/bugs': {
        usage: '/bugs [--all] [--projeto X] [--mes N] [--ano YYYY]',
        description: 'Lista bugs registrados',
        flags: '--all (todos), --projeto X (filtrar projeto)',
        examples: ['/bugs', '/bugs --all', '/bugs --projeto meu-app'],
    },
    '/status': {
        usage: '/status',
        description: 'Exibe dashboard com estatísticas gerais',
        examples: ['/status'],
    },
    '/search': {
        usage: '/search <termo>',
        description: 'Busca entradas por texto',
        examples: ['/search autenticação', '/search "fix de login"'],
    },
    '/dailyadd': {
        usage: '/dailyadd [texto]',
        description: 'Adiciona entrada no diário do dia atual (wizard se sem texto)',
        examples: ['/dailyadd', '/dailyadd implementei o login com JWT'],
    },
    '/taskadd': {
        usage: '/taskadd ["desc"] [--projeto X] [--tags a,b]',
        description: 'Cria nova task (wizard se sem argumentos)',
        examples: ['/taskadd', '/taskadd "Refatorar autenticação" --projeto api'],
    },
    '/bugadd': {
        usage: '/bugadd ["desc"] [--projeto X] [--severity alta]',
        description: 'Registra novo bug (wizard se sem argumentos)',
        flags: '--severity: baixa | media | alta | critica',
        examples: ['/bugadd', '/bugadd "NPE ao salvar" --severity alta'],
    },
    '/summary': {
        usage: '/summary [--mes N] [--ano YYYY]',
        description: 'Gera resumo IA do período (wizard se sem argumentos)',
        examples: ['/summary', '/summary --mes 3 --ano 2025'],
    },
    '/summaryby': {
        usage: '/summaryby [criterio]',
        description: 'Gera resumo IA por critério (wizard se sem argumento)',
        examples: ['/summaryby', '/summaryby projeto'],
    },
    '/help': {
        usage: '/help [/comando]',
        description: 'Lista comandos disponíveis ou exibe detalhes de um comando',
        examples: ['/help', '/help /taskadd'],
    },
    '/exit': {
        usage: '/exit',
        description: 'Encerra a sessão interativa (também: /quit, /q)',
        examples: ['/exit'],
    },
};
function renderHelp(specificCmd) {
    if (specificCmd) {
        const key = specificCmd.startsWith('/') ? specificCmd : `/${specificCmd}`;
        const help = COMMANDS[key.toLowerCase()];
        if (!help) {
            console.log(ui.warn(`Comando não encontrado: ${chalk.bold(key)}`));
            console.log(ui.info('Use /help para ver todos os comandos.'));
            console.log();
            return;
        }
        console.log(ui.header(key));
        console.log(`  ${chalk.gray('Uso:')}        ${chalk.bold(help.usage)}`);
        console.log(`  ${chalk.gray('Descrição:')}  ${help.description}`);
        if (help.flags) {
            console.log(`  ${chalk.gray('Flags:')}      ${help.flags}`);
        }
        if (help.examples && help.examples.length > 0) {
            console.log(`  ${chalk.gray('Exemplos:')}`);
            help.examples.forEach(ex => console.log(`    ${chalk.hex('#06B6D4')(ex)}`));
        }
        console.log();
        return;
    }
    console.log(ui.header('Comandos disponíveis'));
    console.log();
    const rows = Object.entries(COMMANDS).map(([cmd, help]) => [
        chalk.hex('#7C3AED').bold(cmd),
        chalk.gray(help.usage.replace(cmd, '').trim()),
        help.description,
    ]);
    console.log(ui.table(['Comando', 'Flags / Args', 'Descrição'], rows));
    console.log();
    console.log(ui.info('Para detalhes de um comando: /help /taskadd'));
    console.log();
}
/** Extract unique categories from the current month's daily file. */
function getRecentCategories() {
    try {
        const root = findProjectRoot();
        const fm = new FileManager(root);
        const result = fm.readDaily();
        if (!result)
            return [];
        const cats = new Set();
        for (const entry of result.entries) {
            for (const item of entry.items) {
                if (item.category)
                    cats.add(item.category);
            }
        }
        return Array.from(cats).slice(0, 5);
    }
    catch {
        return [];
    }
}
/** Run the /dailyadd wizard using inquirer prompts. */
async function runDailyAddWizard() {
    // Merge categories from daily file with custom persisted tags (deduplicated, case insensitive)
    const recentCategories = getRecentCategories();
    const customTags = getCustomTags();
    const seen = new Set();
    const allTags = [];
    for (const t of [...customTags, ...recentCategories]) {
        const key = t.toLowerCase();
        if (!seen.has(key)) {
            seen.add(key);
            allTags.push(t);
        }
    }
    const categoryChoices = [
        { name: '[0] Criar nova tag', value: '__new__' },
        ...allTags.map(c => ({ name: `[${c}]`, value: c })),
        { name: 'Sem prefixo', value: '' },
    ];
    try {
        // Single prompt call to avoid inquirer v9 multi-call stdin issues
        const answers = await inquirer.prompt([
            {
                type: 'input',
                name: 'description',
                message: 'Descrição da atividade:',
                validate: (v) => v.trim().length > 0 || 'Informe uma descrição.',
            },
            {
                type: 'list',
                name: 'category',
                message: 'Tag/prefixo:',
                choices: categoryChoices,
            },
            {
                type: 'input',
                name: 'newTag',
                message: 'Nome da nova tag:',
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                when: (ans) => ans.category === '__new__',
                validate: (v) => v.trim().length > 0 || 'Informe um nome para a tag.',
            },
        ]);
        let selectedTag = answers.category;
        if (answers.category === '__new__' && answers.newTag) {
            const trimmedTag = answers.newTag.trim();
            const added = addCustomTag(trimmedTag);
            if (added) {
                console.log(ui.ok(`Tag "${trimmedTag}" criada com sucesso.`));
            }
            else {
                console.log(ui.warn(`Tag "${trimmedTag}" já existe.`));
            }
            selectedTag = trimmedTag;
        }
        let text = answers.description.trim();
        if (selectedTag && selectedTag !== '__new__') {
            text = `[${selectedTag}] ${text}`;
        }
        await dailyAddCommand(text);
    }
    catch (err) {
        // Ctrl+C / user cancelled (inquirer throws on force-close)
        if (err instanceof Error &&
            (err.message.includes('force closed') || err.name === 'ExitPromptError')) {
            console.log();
            console.log(ui.warn('Wizard cancelado.'));
            return;
        }
        throw err;
    }
}
/** Run the /taskadd wizard using inquirer prompts. */
async function runTaskAddWizard(prefilled) {
    try {
        // Step 1: Description
        let description = prefilled.description ?? '';
        if (!description.trim()) {
            const ans = await inquirer.prompt([
                {
                    type: 'input',
                    name: 'description',
                    message: 'Descrição da task:',
                    validate: (v) => v.trim().length > 0 || 'Informe uma descrição.',
                },
            ]);
            description = ans.description.trim();
        }
        // Step 2: Project
        let projeto = prefilled.projeto ?? undefined;
        if (!projeto) {
            const recentProjects = getRecentProjects(5);
            const projectChoices = [
                ...recentProjects.map(p => ({ name: p, value: p })),
                { name: 'Novo projeto', value: '__new__' },
                { name: 'Sem projeto', value: '' },
            ];
            const { projectChoice } = await inquirer.prompt([
                {
                    type: 'list',
                    name: 'projectChoice',
                    message: 'Projeto:',
                    choices: projectChoices,
                },
            ]);
            if (projectChoice === '__new__') {
                const { newProject } = await inquirer.prompt([
                    {
                        type: 'input',
                        name: 'newProject',
                        message: 'Nome do projeto:',
                        validate: (v) => v.trim().length > 0 || 'Informe um nome.',
                    },
                ]);
                projeto = newProject.trim() || undefined;
            }
            else {
                projeto = projectChoice || undefined;
            }
        }
        // Step 3: Tags
        let tagsStr = prefilled.tags ?? undefined;
        if (tagsStr === undefined) {
            const recentTagsList = getRecentTags(5);
            const tagChoices = [
                ...recentTagsList.map(t => ({ name: t, value: t })),
                { name: 'Novas tags', value: '__new__' },
                { name: 'Pular', value: '' },
            ];
            const { tagChoice } = await inquirer.prompt([
                {
                    type: 'list',
                    name: 'tagChoice',
                    message: 'Tags (opcional):',
                    choices: tagChoices,
                },
            ]);
            if (tagChoice === '__new__') {
                const { newTags } = await inquirer.prompt([
                    {
                        type: 'input',
                        name: 'newTags',
                        message: 'Tags (separadas por vírgula):',
                    },
                ]);
                tagsStr = newTags.trim() || undefined;
            }
            else {
                tagsStr = tagChoice || undefined;
            }
        }
        // Create the task
        await taskAddCommand(description, { projeto, tags: tagsStr });
        // Record in history
        if (projeto)
            recordProject(projeto);
        if (tagsStr)
            recordTags(tagsStr.split(',').map(t => t.trim()).filter(Boolean));
    }
    catch (err) {
        if (err instanceof Error &&
            (err.message.includes('force closed') || err.name === 'ExitPromptError')) {
            console.log();
            console.log(ui.warn('Wizard cancelado.'));
            return;
        }
        throw err;
    }
}
/** Run the /bugadd wizard using inquirer prompts. */
async function runBugAddWizard(prefilled) {
    const SEVERITIES = ['baixa', 'media', 'alta', 'critica'];
    try {
        // Step 1: Description
        let description = prefilled.description ?? '';
        if (!description.trim()) {
            const ans = await inquirer.prompt([
                {
                    type: 'input',
                    name: 'description',
                    message: 'Descrição do bug:',
                    validate: (v) => v.trim().length > 0 || 'Informe uma descrição.',
                },
            ]);
            description = ans.description.trim();
        }
        // Step 2: Project
        let projeto = prefilled.projeto ?? undefined;
        if (!projeto) {
            const recentProjects = getRecentProjects(5);
            const projectChoices = [
                ...recentProjects.map(p => ({ name: p, value: p })),
                { name: 'Novo projeto', value: '__new__' },
                { name: 'Sem projeto', value: '' },
            ];
            const { projectChoice } = await inquirer.prompt([
                {
                    type: 'list',
                    name: 'projectChoice',
                    message: 'Projeto:',
                    choices: projectChoices,
                },
            ]);
            if (projectChoice === '__new__') {
                const { newProject } = await inquirer.prompt([
                    {
                        type: 'input',
                        name: 'newProject',
                        message: 'Nome do projeto:',
                        validate: (v) => v.trim().length > 0 || 'Informe um nome.',
                    },
                ]);
                projeto = newProject.trim() || undefined;
            }
            else {
                projeto = projectChoice || undefined;
            }
        }
        // Step 3: Severity
        let severity = prefilled.severity ?? undefined;
        if (!severity) {
            const severityChoices = SEVERITIES.map(s => ({
                name: s === 'media' ? `${s} (padrão)` : s,
                value: s,
            }));
            const { severityChoice } = await inquirer.prompt([
                {
                    type: 'list',
                    name: 'severityChoice',
                    message: 'Severidade:',
                    choices: severityChoices,
                    default: 'media',
                },
            ]);
            severity = severityChoice;
        }
        // Create the bug
        await bugAddCommand(description, { projeto, severity });
        // Record project in history
        if (projeto)
            recordProject(projeto);
    }
    catch (err) {
        if (err instanceof Error &&
            (err.message.includes('force closed') || err.name === 'ExitPromptError')) {
            console.log();
            console.log(ui.warn('Wizard cancelado.'));
            return;
        }
        throw err;
    }
}
/** Run the /summary wizard to select period. */
async function runSummaryWizard() {
    const { year: cy, month: cm } = getCurrentDate();
    try {
        const periodChoices = [
            { name: 'Este mês', value: 'current' },
            { name: 'Semana passada', value: 'lastweek' },
            { name: 'Mês/ano específico', value: 'specific' },
        ];
        const { periodChoice } = await inquirer.prompt([
            {
                type: 'list',
                name: 'periodChoice',
                message: 'Período do resumo:',
                choices: periodChoices,
            },
        ]);
        if (periodChoice === 'current') {
            await summaryCommand({ mes: String(cm), ano: String(cy) });
        }
        else if (periodChoice === 'lastweek') {
            // Calculate last Monday
            const today = new Date(cy, cm - 1, getCurrentDate().day);
            const dow = today.getDay();
            const daysToLastMon = (dow === 0 ? 6 : dow - 1) + 7;
            const lastMonday = new Date(today);
            lastMonday.setDate(today.getDate() - daysToLastMon);
            const ref = `${lastMonday.getFullYear()}-${String(lastMonday.getMonth() + 1).padStart(2, '0')}-${String(lastMonday.getDate()).padStart(2, '0')}`;
            await summaryByCommand('week', ref);
        }
        else {
            // Specific month/year
            const { mes, ano } = await inquirer.prompt([
                {
                    type: 'input',
                    name: 'mes',
                    message: 'Mês (1-12):',
                    default: String(cm),
                    validate: (v) => {
                        const n = parseInt(v, 10);
                        return (n >= 1 && n <= 12) || 'Mês inválido.';
                    },
                },
                {
                    type: 'input',
                    name: 'ano',
                    message: 'Ano (YYYY):',
                    default: String(cy),
                    validate: (v) => {
                        const n = parseInt(v, 10);
                        return (n >= 2020 && n <= 2100) || 'Ano inválido.';
                    },
                },
            ]);
            await summaryCommand({ mes, ano });
        }
    }
    catch (err) {
        if (err instanceof Error &&
            (err.message.includes('force closed') || err.name === 'ExitPromptError')) {
            console.log();
            console.log(ui.warn('Wizard cancelado.'));
            return;
        }
        throw err;
    }
}
/** Run the /summaryby wizard to select criteria. */
async function runSummaryByWizard() {
    const { year: cy, month: cm } = getCurrentDate();
    try {
        const criteriaChoices = [
            { name: 'Semana (week)', value: 'week' },
            { name: 'Mês (month)', value: 'month' },
            { name: 'Ano (year)', value: 'year' },
        ];
        const { criteria } = await inquirer.prompt([
            {
                type: 'list',
                name: 'criteria',
                message: 'Critério do resumo:',
                choices: criteriaChoices,
            },
        ]);
        let referencia;
        if (criteria === 'week') {
            const { refDate } = await inquirer.prompt([
                {
                    type: 'input',
                    name: 'refDate',
                    message: 'Data de referência (YYYY-MM-DD, Enter = esta semana):',
                    default: '',
                },
            ]);
            referencia = refDate.trim() || undefined;
        }
        else if (criteria === 'month') {
            const { mes, ano } = await inquirer.prompt([
                {
                    type: 'input',
                    name: 'mes',
                    message: 'Mês (1-12):',
                    default: String(cm),
                    validate: (v) => {
                        const n = parseInt(v, 10);
                        return (n >= 1 && n <= 12) || 'Mês inválido.';
                    },
                },
                {
                    type: 'input',
                    name: 'ano',
                    message: 'Ano (YYYY):',
                    default: String(cy),
                    validate: (v) => {
                        const n = parseInt(v, 10);
                        return (n >= 2020 && n <= 2100) || 'Ano inválido.';
                    },
                },
            ]);
            referencia = `${ano}-${mes.padStart(2, '0')}`;
        }
        else {
            const { ano } = await inquirer.prompt([
                {
                    type: 'input',
                    name: 'ano',
                    message: 'Ano (YYYY):',
                    default: String(cy),
                    validate: (v) => {
                        const n = parseInt(v, 10);
                        return (n >= 2020 && n <= 2100) || 'Ano inválido.';
                    },
                },
            ]);
            referencia = ano.trim() || undefined;
        }
        await summaryByCommand(criteria, referencia);
    }
    catch (err) {
        if (err instanceof Error &&
            (err.message.includes('force closed') || err.name === 'ExitPromptError')) {
            console.log();
            console.log(ui.warn('Wizard cancelado.'));
            return;
        }
        throw err;
    }
}
async function handleCommand(inputStr) {
    const tokens = tokenize(inputStr);
    if (tokens.length === 0)
        return;
    const cmd = tokens[0].toLowerCase();
    const args = parseArgs(tokens.slice(1));
    if (sessionMode === 'step') {
        console.clear();
        renderHeader();
    }
    else {
        console.log();
    }
    try {
        switch (cmd) {
            case '/daily': {
                await dailyCommand({
                    mes: args['mes'],
                    ano: args['ano'],
                });
                break;
            }
            case '/tasks': {
                await tasksCommand({
                    mes: args['mes'],
                    ano: args['ano'],
                    projeto: args['projeto'],
                    all: args['all'] === 'true',
                });
                break;
            }
            case '/bugs': {
                await bugsCommand({
                    mes: args['mes'],
                    ano: args['ano'],
                    projeto: args['projeto'],
                    all: args['all'] === 'true',
                });
                break;
            }
            case '/status': {
                await statusCommand();
                break;
            }
            case '/search': {
                const term = args['_'] || '';
                await searchCommand(term);
                break;
            }
            case '/dailyadd': {
                const text = args['_'] || '';
                if (text) {
                    await dailyAddCommand(text);
                }
                else {
                    await runDailyAddWizard();
                }
                break;
            }
            case '/taskadd': {
                const description = args['_'] || '';
                const projeto = args['projeto'];
                const tags = args['tags'];
                if (description) {
                    await taskAddCommand(description, { projeto, tags });
                    if (projeto)
                        recordProject(projeto);
                    if (tags)
                        recordTags(tags.split(',').map((t) => t.trim()).filter(Boolean));
                }
                else {
                    await runTaskAddWizard({ projeto, tags });
                }
                break;
            }
            case '/bugadd': {
                const description = args['_'] || '';
                const projeto = args['projeto'];
                const severity = args['severity'];
                if (description) {
                    await bugAddCommand(description, { projeto, severity });
                    if (projeto)
                        recordProject(projeto);
                }
                else {
                    await runBugAddWizard({ projeto, severity });
                }
                break;
            }
            case '/summary': {
                const mes = args['mes'];
                const ano = args['ano'];
                if (mes || ano) {
                    await summaryCommand({ mes, ano });
                }
                else {
                    await runSummaryWizard();
                }
                break;
            }
            case '/summaryby': {
                const criteria = args['_'] || '';
                if (criteria) {
                    await summaryByCommand(criteria);
                }
                else {
                    await runSummaryByWizard();
                }
                break;
            }
            case '/help': {
                const specificCmd = args['_'] || undefined;
                renderHelp(specificCmd);
                break;
            }
            default: {
                console.log(ui.warn(`Comando desconhecido: ${chalk.bold(inputStr)}`));
                console.log(ui.info('Digite /help para ver os comandos disponíveis.'));
                console.log();
                break;
            }
        }
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.log(ui.err(`Erro ao executar comando: ${message}`));
        console.log();
    }
}
/** Read a single line from stdin via a fresh readline interface. */
function readPromptLine() {
    return new Promise((resolve) => {
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout,
            terminal: true,
        });
        let resolved = false;
        const doResolve = (value) => {
            if (resolved)
                return;
            resolved = true;
            rl.close();
            resolve(value);
        };
        process.stdout.write(chalk.hex('#7C3AED').bold('> '));
        rl.once('line', (line) => {
            doResolve(line);
        });
        rl.once('SIGINT', () => {
            console.log();
            doResolve(null);
        });
        rl.once('close', () => {
            doResolve(null);
        });
    });
}
export async function startInteractiveSession(mode = 'default') {
    sessionMode = mode;
    // Enter alternate screen buffer (like vim/OpenCode — restores terminal on exit)
    process.stdout.write('\x1b[?1049h');
    process.once('exit', () => process.stdout.write('\x1b[?1049l'));
    renderHeader();
    while (true) {
        let input;
        try {
            input = await readPromptLine();
        }
        catch {
            break;
        }
        // EOF or Ctrl+C
        if (input === null) {
            console.log(ui.ok('Sessão encerrada.'));
            console.log();
            break;
        }
        const trimmed = input.trim();
        if (!trimmed)
            continue;
        if (trimmed === '/exit' || trimmed === '/quit' || trimmed === '/q') {
            console.log();
            console.log(ui.ok('Até logo! Sessão encerrada.'));
            console.log();
            break;
        }
        await handleCommand(trimmed);
    }
    process.exit(0);
}
//# sourceMappingURL=interactive.js.map