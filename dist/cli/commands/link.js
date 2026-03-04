// aidp link — manually link a daily entry to a task/bug
import fs from 'node:fs';
import inquirer from 'inquirer';
import { FileManager } from '../../core/fileManager.js';
import { Indexer } from '../../core/indexer.js';
import { findProjectRoot, loadConfig } from '../../config/loader.js';
import { ui } from '../ui.js';
import { getCurrentDate } from '../../config/defaults.js';
export async function linkCommand(id) {
    const root = findProjectRoot();
    loadConfig(root);
    const fm = new FileManager(root);
    const indexer = new Indexer(root, fm);
    const cache = indexer.buildIndex();
    // Validate the ID
    const entry = cache.entries[id.toUpperCase()];
    if (!entry) {
        console.log(ui.err(`ID "${id}" não encontrado no índice.`));
        console.log(ui.info('Use `aidp tasks` ou `aidp bugs` para ver IDs disponíveis.'));
        return;
    }
    // Get current month's daily
    const { year, month } = getCurrentDate();
    const daily = fm.readDaily(year, month);
    if (!daily || daily.entries.length === 0) {
        console.log(ui.err('Nenhuma entrada na daily do mês atual.'));
        return;
    }
    // Find unlinked daily items
    const unlinked = [];
    for (const dayEntry of daily.entries) {
        for (let i = 0; i < dayEntry.items.length; i++) {
            const item = dayEntry.items[i];
            if (!item.linkedId) {
                const cat = item.category ? `[${item.category}] ` : '';
                const pend = item.isPending ? '→ pendente: ' : '';
                unlinked.push({
                    label: `${dayEntry.date} — ${cat}${pend}${item.text}`,
                    date: dayEntry.date,
                    itemIndex: i,
                    rawLine: item.text,
                });
            }
        }
    }
    if (unlinked.length === 0) {
        console.log(ui.warn('Todas as entradas da daily já estão vinculadas.'));
        return;
    }
    console.log(ui.banner());
    console.log();
    console.log(ui.header(`Vincular ${id} — ${entry.title}`));
    console.log();
    const { selectedIndex } = await inquirer.prompt([
        {
            type: 'list',
            name: 'selectedIndex',
            message: 'Selecione a entrada da daily para vincular:',
            choices: [
                ...unlinked.map((u, i) => ({ name: u.label, value: i })),
                { name: 'Cancelar', value: null },
            ],
        },
    ]);
    if (selectedIndex === null) {
        console.log(ui.info('Operação cancelada.'));
        return;
    }
    const selected = unlinked[selectedIndex];
    // Rewrite the daily file to insert {ID} after the selected entry
    const dailyPath = fm.getDailyPath(year, month);
    let content = fs.readFileSync(dailyPath, 'utf-8');
    const lines = content.split('\n');
    // Find the line in the file matching this entry
    let found = false;
    let dayCount = 0;
    let itemCount = 0;
    let targetDate = '';
    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
        const line = lines[lineIdx];
        const dateMatch = line.match(/^## (\d{2}\/\d{2}\/\d{2})/);
        if (dateMatch) {
            targetDate = dateMatch[1];
            itemCount = -1;
            dayCount++;
            continue;
        }
        if (targetDate === selected.date) {
            const trimmed = line.trim();
            if (trimmed.startsWith('- ') || trimmed.startsWith('-> ')) {
                itemCount++;
                if (itemCount === selected.itemIndex) {
                    // Insert {ID} at end of text (before any trailing newline)
                    lines[lineIdx] = line.replace(/(\s*)$/, ` {${id.toUpperCase()}}$1`);
                    found = true;
                    break;
                }
            }
        }
    }
    if (!found) {
        console.log(ui.err('Não foi possível localizar a linha no arquivo.'));
        return;
    }
    fs.writeFileSync(dailyPath, lines.join('\n'), 'utf-8');
    // Update index cache
    const relDailyPath = `dailys/${year}/${dailyPath.split('/dailys/')[1]}`;
    indexer.saveConfirmedLinks([{ entryId: id.toUpperCase(), dailyPath: relDailyPath }], cache);
    console.log();
    console.log(ui.ok(`Vinculado: "${selected.rawLine}" → ${id.toUpperCase()}`));
    console.log();
}
//# sourceMappingURL=link.js.map