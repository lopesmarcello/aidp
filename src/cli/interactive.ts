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
import { FileManager } from '../core/fileManager.js';
import { findProjectRoot } from '../config/loader.js';
import { getRecentProjects, getRecentTags, recordProject, recordTags } from '../core/history.js';

const VERSION = '0.1.0';

function renderHeader(): void {
  const date = getCurrentDate();
  const dateStr = `${String(date.day).padStart(2, '0')}/${String(date.month).padStart(2, '0')}/${date.year}`;

  console.log();
  console.log(chalk.hex('#7C3AED').bold('  ╭─────────────────────────────────────╮'));
  console.log(chalk.hex('#7C3AED').bold('  │') + chalk.bold('  aidp') + chalk.gray(' — Individual Dev Process ') + chalk.hex('#7C3AED').bold(' │'));
  console.log(chalk.hex('#7C3AED').bold('  │') + chalk.gray(`  v${VERSION}`) + '  ' + chalk.hex('#06B6D4')(dateStr) + '                  ' + chalk.hex('#7C3AED').bold('│'));
  console.log(chalk.hex('#7C3AED').bold('  ╰─────────────────────────────────────╯'));
  console.log();
  console.log(ui.info('Sessão interativa iniciada. Digite /help para ver os comandos disponíveis.'));
  console.log(ui.info('Digite /exit para sair.'));
  console.log();
}

/**
 * Parse a command line string into tokens, respecting quoted strings.
 * e.g. `/search "foo bar"` => ['/search', 'foo bar']
 */
function tokenize(input: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let inQuote = false;
  let quoteChar = '';

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuote) {
      if (ch === quoteChar) {
        inQuote = false;
      } else {
        current += ch;
      }
    } else if (ch === '"' || ch === "'") {
      inQuote = true;
      quoteChar = ch;
    } else if (ch === ' ' || ch === '\t') {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
    } else {
      current += ch;
    }
  }
  if (current.length > 0) tokens.push(current);
  return tokens;
}

/**
 * Parse flag-style args from a token array.
 * Returns a map of flag -> value (or 'true' for boolean flags).
 * Positional args are stored under key '_'.
 */
function parseArgs(tokens: string[]): Record<string, string> {
  const result: Record<string, string> = { _: '' };
  const positional: string[] = [];

  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i];
    if (tok.startsWith('--')) {
      const flag = tok.slice(2);
      if (i + 1 < tokens.length && !tokens[i + 1].startsWith('--')) {
        result[flag] = tokens[i + 1];
        i += 2;
      } else {
        result[flag] = 'true';
        i += 1;
      }
    } else {
      positional.push(tok);
      i += 1;
    }
  }

  result['_'] = positional.join(' ');
  return result;
}

interface CommandHelp {
  usage: string;
  description: string;
  flags?: string;
  examples?: string[];
}

const COMMANDS: Record<string, CommandHelp> = {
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

function renderHelp(specificCmd?: string): void {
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
function getRecentCategories(): string[] {
  try {
    const root = findProjectRoot();
    const fm = new FileManager(root);
    const result = fm.readDaily();
    if (!result) return [];
    const cats = new Set<string>();
    for (const entry of result.entries) {
      for (const item of entry.items) {
        if (item.category) cats.add(item.category);
      }
    }
    return Array.from(cats).slice(0, 5);
  } catch {
    return [];
  }
}

/** Run the /dailyadd wizard using inquirer prompts. */
async function runDailyAddWizard(): Promise<void> {
  const recentCategories = getRecentCategories();

  try {
    const { description } = await inquirer.prompt<{ description: string }>([
      {
        type: 'input',
        name: 'description',
        message: 'Descrição da atividade:',
        validate: (v: string) => v.trim().length > 0 || 'Informe uma descrição.',
      },
    ]);

    let text = description.trim();

    if (recentCategories.length > 0) {
      const categoryChoices = [
        ...recentCategories.map(c => ({ name: `[${c}]`, value: c })),
        { name: 'Sem prefixo', value: '' },
      ];

      const { category } = await inquirer.prompt<{ category: string }>([
        {
          type: 'list',
          name: 'category',
          message: 'Categoria/prefixo:',
          choices: categoryChoices,
        },
      ]);

      if (category) {
        text = `[${category}] ${text}`;
      }
    }

    await dailyAddCommand(text);
  } catch (err) {
    // Ctrl+C / user cancelled (inquirer throws on force-close)
    if (
      err instanceof Error &&
      (err.message.includes('force closed') || err.name === 'ExitPromptError')
    ) {
      console.log();
      console.log(ui.warn('Wizard cancelado.'));
      return;
    }
    throw err;
  }
}

/** Run the /taskadd wizard using inquirer prompts. */
async function runTaskAddWizard(prefilled: { description?: string; projeto?: string; tags?: string }): Promise<void> {
  try {
    // Step 1: Description
    let description = prefilled.description ?? '';
    if (!description.trim()) {
      const ans = await inquirer.prompt<{ description: string }>([
        {
          type: 'input',
          name: 'description',
          message: 'Descrição da task:',
          validate: (v: string) => v.trim().length > 0 || 'Informe uma descrição.',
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

      const { projectChoice } = await inquirer.prompt<{ projectChoice: string }>([
        {
          type: 'list',
          name: 'projectChoice',
          message: 'Projeto:',
          choices: projectChoices,
        },
      ]);

      if (projectChoice === '__new__') {
        const { newProject } = await inquirer.prompt<{ newProject: string }>([
          {
            type: 'input',
            name: 'newProject',
            message: 'Nome do projeto:',
            validate: (v: string) => v.trim().length > 0 || 'Informe um nome.',
          },
        ]);
        projeto = newProject.trim() || undefined;
      } else {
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

      const { tagChoice } = await inquirer.prompt<{ tagChoice: string }>([
        {
          type: 'list',
          name: 'tagChoice',
          message: 'Tags (opcional):',
          choices: tagChoices,
        },
      ]);

      if (tagChoice === '__new__') {
        const { newTags } = await inquirer.prompt<{ newTags: string }>([
          {
            type: 'input',
            name: 'newTags',
            message: 'Tags (separadas por vírgula):',
          },
        ]);
        tagsStr = newTags.trim() || undefined;
      } else {
        tagsStr = tagChoice || undefined;
      }
    }

    // Create the task
    await taskAddCommand(description, { projeto, tags: tagsStr });

    // Record in history
    if (projeto) recordProject(projeto);
    if (tagsStr) recordTags(tagsStr.split(',').map(t => t.trim()).filter(Boolean));
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('force closed') || err.name === 'ExitPromptError')
    ) {
      console.log();
      console.log(ui.warn('Wizard cancelado.'));
      return;
    }
    throw err;
  }
}

/** Run the /bugadd wizard using inquirer prompts. */
async function runBugAddWizard(prefilled: { description?: string; projeto?: string; severity?: string }): Promise<void> {
  const SEVERITIES = ['baixa', 'media', 'alta', 'critica'];

  try {
    // Step 1: Description
    let description = prefilled.description ?? '';
    if (!description.trim()) {
      const ans = await inquirer.prompt<{ description: string }>([
        {
          type: 'input',
          name: 'description',
          message: 'Descrição do bug:',
          validate: (v: string) => v.trim().length > 0 || 'Informe uma descrição.',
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

      const { projectChoice } = await inquirer.prompt<{ projectChoice: string }>([
        {
          type: 'list',
          name: 'projectChoice',
          message: 'Projeto:',
          choices: projectChoices,
        },
      ]);

      if (projectChoice === '__new__') {
        const { newProject } = await inquirer.prompt<{ newProject: string }>([
          {
            type: 'input',
            name: 'newProject',
            message: 'Nome do projeto:',
            validate: (v: string) => v.trim().length > 0 || 'Informe um nome.',
          },
        ]);
        projeto = newProject.trim() || undefined;
      } else {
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

      const { severityChoice } = await inquirer.prompt<{ severityChoice: string }>([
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
    if (projeto) recordProject(projeto);
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('force closed') || err.name === 'ExitPromptError')
    ) {
      console.log();
      console.log(ui.warn('Wizard cancelado.'));
      return;
    }
    throw err;
  }
}

async function handleCommand(inputStr: string): Promise<void> {
  const tokens = tokenize(inputStr);
  if (tokens.length === 0) return;

  const cmd = tokens[0].toLowerCase();
  const args = parseArgs(tokens.slice(1));

  console.log();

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
        } else {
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
          if (projeto) recordProject(projeto);
          if (tags) recordTags(tags.split(',').map((t: string) => t.trim()).filter(Boolean));
        } else {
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
          if (projeto) recordProject(projeto);
        } else {
          await runBugAddWizard({ projeto, severity });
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
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.log(ui.err(`Erro ao executar comando: ${message}`));
    console.log();
  }
}

export async function startInteractiveSession(): Promise<void> {
  renderHeader();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: chalk.hex('#7C3AED').bold('> '),
    historySize: 100,
    terminal: true,
  });

  rl.prompt();

  rl.on('line', async (line: string) => {
    const input = line.trim();

    if (!input) {
      rl.prompt();
      return;
    }

    if (input === '/exit' || input === '/quit' || input === '/q') {
      console.log();
      console.log(ui.ok('Até logo! Sessão encerrada.'));
      console.log();
      rl.close();
      process.exit(0);
    }

    // Pause readline while handling async command
    rl.pause();
    await handleCommand(input);
    rl.resume();
    rl.prompt();
  });

  rl.on('SIGINT', () => {
    // Ctrl+C on empty prompt: close session
    console.log();
    console.log(ui.ok('Sessão encerrada.'));
    console.log();
    rl.close();
    process.exit(0);
  });

  rl.on('close', () => {
    process.exit(0);
  });
}
