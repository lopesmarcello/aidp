import { FileManager } from '../../core/fileManager.js';
import { findProjectRoot } from '../../config/loader.js';
import { ui } from '../ui.js';
import { getCurrentDate, MONTHS_PT } from '../../config/defaults.js';
export async function taskAddCommand(description, options) {
    const root = findProjectRoot();
    const fm = new FileManager(root);
    if (!description || description.trim().length === 0) {
        console.log(ui.err('Informe uma descrição para a task.'));
        console.log(ui.info(`Uso: ${ui.primary('aidp taskadd "Descrição" --projeto nome')}`));
        return;
    }
    const tags = options.tags ? options.tags.split(',').map(t => t.trim()) : [];
    const { filePath, id } = fm.addTask(description.trim(), {
        projeto: options.projeto,
        tags,
    });
    console.log(ui.ok(`Task criada: ${ui.accent(id)}`));
    console.log(ui.subheader(description.trim()));
    if (options.projeto) {
        console.log(ui.subheader(`Projeto: ${ui.secondary(options.projeto)}`));
    }
    console.log(ui.dim(`    → ${filePath}`));
    console.log();
    console.log(ui.info(`Referencie na daily com ${ui.accent(`{${id}}`)}`));
}
export async function tasksCommand(options) {
    const root = findProjectRoot();
    const fm = new FileManager(root);
    const { year: cy, month: cm } = getCurrentDate();
    const year = options.ano ? parseInt(options.ano, 10) : cy;
    let tasks;
    if (options.all) {
        tasks = fm.readAllTasks(year);
    }
    else {
        const month = options.mes ? parseInt(options.mes, 10) : cm;
        tasks = fm.readTasks(year, month);
    }
    // Filter by projeto if specified
    if (options.projeto) {
        tasks = tasks.filter(t => t.data.projeto?.toLowerCase().includes(options.projeto.toLowerCase()));
    }
    if (tasks.length === 0) {
        console.log(ui.warn('Nenhuma task encontrada para o período.'));
        console.log(ui.info(`Use ${ui.primary('aidp taskadd "descrição"')} para adicionar.`));
        return;
    }
    const periodLabel = options.all
        ? `${year}`
        : `${MONTHS_PT[options.mes ? parseInt(options.mes, 10) : cm]} ${year}`;
    console.log(ui.header(`Tasks — ${periodLabel}`));
    console.log();
    const rows = tasks.map(t => [
        ui.accent(t.id),
        t.title,
        t.data.projeto || ui.dim('—'),
        t.data.data,
        (t.data.tags || []).join(', ') || ui.dim('—'),
    ]);
    console.log(ui.table(['ID', 'Descrição', 'Projeto', 'Data', 'Tags'], rows));
    console.log();
    console.log(ui.dim(`  Total: ${tasks.length} task(s)`));
}
//# sourceMappingURL=tasks.js.map