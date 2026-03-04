import { FileManager } from '../../core/fileManager.js';
import { findProjectRoot } from '../../config/loader.js';
import { ui } from '../ui.js';
export async function searchCommand(term) {
    const root = findProjectRoot();
    const fm = new FileManager(root);
    if (!term || term.trim().length === 0) {
        console.log(ui.err('Informe um termo de busca.'));
        console.log(ui.info(`Uso: ${ui.primary('aidp search "termo"')}`));
        return;
    }
    console.log(ui.header(`Buscando "${term}"...`));
    console.log();
    const results = await fm.searchAll(term.trim());
    if (results.length === 0) {
        console.log(ui.warn('Nenhum resultado encontrado.'));
        return;
    }
    let lastFile = '';
    for (const r of results) {
        if (r.file !== lastFile) {
            console.log(`  ${ui.secondary(r.file)}`);
            lastFile = r.file;
        }
        // Highlight the term in the line
        const highlighted = r.line.replace(new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), (match) => ui.accent(match));
        console.log(`    ${ui.dim(`L${r.lineNum}:`)} ${highlighted}`);
    }
    console.log();
    console.log(ui.dim(`  ${results.length} resultado(s) encontrado(s)`));
}
//# sourceMappingURL=search.js.map