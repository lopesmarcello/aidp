import { FileManager } from '../../core/fileManager.js';
import { findProjectRoot } from '../../config/loader.js';
import { ui } from '../ui.js';
import { getCurrentDate, MONTHS_PT } from '../../config/defaults.js';
export async function bugAddCommand(description, options) {
    const root = findProjectRoot();
    const fm = new FileManager(root);
    if (!description || description.trim().length === 0) {
        console.log(ui.err('Informe uma descrição para o bug.'));
        console.log(ui.info(`Uso: ${ui.primary('aidp bugadd "Descrição" --projeto nome --severity alta')}`));
        return;
    }
    const tags = options.tags ? options.tags.split(',').map(t => t.trim()) : [];
    const { filePath, id } = fm.addBug(description.trim(), {
        projeto: options.projeto,
        severity: options.severity,
        tags,
    });
    console.log(ui.ok(`Bug registrado: ${ui.accent(id)}`));
    console.log(ui.subheader(description.trim()));
    if (options.projeto) {
        console.log(ui.subheader(`Projeto: ${ui.secondary(options.projeto)}`));
    }
    if (options.severity) {
        console.log(ui.subheader(`Severidade: ${ui.severity(options.severity)}`));
    }
    console.log(ui.dim(`    → ${filePath}`));
    console.log();
    console.log(ui.info(`Referencie na daily com ${ui.accent(`{${id}}`)}`));
}
export async function bugsCommand(options) {
    const root = findProjectRoot();
    const fm = new FileManager(root);
    const { year: cy, month: cm } = getCurrentDate();
    const year = options.ano ? parseInt(options.ano, 10) : cy;
    let bugs;
    if (options.all) {
        bugs = fm.readAllBugs(year);
    }
    else {
        const month = options.mes ? parseInt(options.mes, 10) : cm;
        bugs = fm.readBugs(year, month);
    }
    if (options.projeto) {
        bugs = bugs.filter(b => b.data.projeto?.toLowerCase().includes(options.projeto.toLowerCase()));
    }
    if (bugs.length === 0) {
        console.log(ui.warn('Nenhum bug encontrado para o período.'));
        console.log(ui.info(`Use ${ui.primary('aidp bugadd "descrição"')} para adicionar.`));
        return;
    }
    const periodLabel = options.all
        ? `${year}`
        : `${MONTHS_PT[options.mes ? parseInt(options.mes, 10) : cm]} ${year}`;
    console.log(ui.header(`Bugs — ${periodLabel}`));
    console.log();
    const rows = bugs.map(b => [
        ui.accent(b.id),
        b.title,
        b.data.projeto || ui.dim('—'),
        ui.severity(b.data.severity),
        b.data.data,
    ]);
    console.log(ui.table(['ID', 'Descrição', 'Projeto', 'Severidade', 'Data'], rows));
    console.log();
    console.log(ui.dim(`  Total: ${bugs.length} bug(s)`));
}
//# sourceMappingURL=bugs.js.map