import { FileManager } from '../../core/fileManager.js';
import { findProjectRoot } from '../../config/loader.js';
import { ui } from '../ui.js';
import { MONTHS_PT, getCurrentDate } from '../../config/defaults.js';
export async function dailyAddCommand(text) {
    const root = findProjectRoot();
    const fm = new FileManager(root);
    if (!text || text.trim().length === 0) {
        console.log(ui.err('Informe uma descrição para a daily entry.'));
        console.log(ui.info(`Uso: ${ui.primary('aidp dailyadd "Descrição da atividade"')}`));
        return;
    }
    const { filePath, entry } = fm.addDailyEntry(text.trim());
    const { formatted } = getCurrentDate();
    console.log(ui.ok(`Daily atualizada ${ui.dim(`(${formatted})`)}`));
    console.log(ui.dailyItem(text.trim()));
    console.log(ui.dim(`    → ${filePath}`));
}
export async function dailyCommand(options) {
    const root = findProjectRoot();
    const fm = new FileManager(root);
    const { year: cy, month: cm } = getCurrentDate();
    const year = options.ano ? parseInt(options.ano, 10) : cy;
    const month = options.mes ? parseInt(options.mes, 10) : cm;
    const result = fm.readDaily(year, month);
    if (!result) {
        const monthName = MONTHS_PT[month] || String(month);
        console.log(ui.warn(`Nenhuma daily encontrada para ${monthName} ${year}.`));
        console.log(ui.info(`Use ${ui.primary('aidp dailyadd "atividade"')} para começar.`));
        return;
    }
    const monthName = MONTHS_PT[month];
    console.log(ui.header(`Daily ${monthName.charAt(0).toUpperCase() + monthName.slice(1)} ${year}`));
    for (const entry of result.entries) {
        console.log(ui.dailyDate(entry.date));
        for (const item of entry.items) {
            // Highlight linked IDs
            let displayText = item.text;
            if (item.linkedId) {
                displayText = displayText.replace(`{${item.linkedId}}`, ui.accent(`{${item.linkedId}}`));
            }
            console.log(ui.dailyItem(displayText, item.category, item.isPending));
        }
    }
    console.log();
}
//# sourceMappingURL=daily.js.map