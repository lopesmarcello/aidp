import readline from 'readline';
import chalk from 'chalk';
import { ui } from './ui.js';
import { getCurrentDate } from '../config/defaults.js';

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

    // Unknown command — friendly message
    console.log();
    console.log(ui.warn(`Comando desconhecido: ${chalk.bold(input)}`));
    console.log(ui.info('Digite /help para ver os comandos disponíveis.'));
    console.log();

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
