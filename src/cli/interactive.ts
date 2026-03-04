import readline from 'readline';
import chalk from 'chalk';
import { ui } from './ui.js';
import { getCurrentDate } from '../config/defaults.js';
import { dailyCommand } from './commands/daily.js';
import { tasksCommand } from './commands/tasks.js';
import { bugsCommand } from './commands/bugs.js';
import { statusCommand } from './commands/status.js';
import { searchCommand } from './commands/search.js';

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

async function handleCommand(input: string): Promise<void> {
  const tokens = tokenize(input);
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

      default: {
        console.log(ui.warn(`Comando desconhecido: ${chalk.bold(input)}`));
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
