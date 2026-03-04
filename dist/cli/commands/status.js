import { FileManager } from '../../core/fileManager.js';
import { findProjectRoot, loadConfig } from '../../config/loader.js';
import { ui } from '../ui.js';
import { getCurrentDate, MONTHS_PT } from '../../config/defaults.js';
export async function statusCommand() {
    const root = findProjectRoot();
    const fm = new FileManager(root);
    const config = loadConfig(root);
    const { year, month } = getCurrentDate();
    const monthName = MONTHS_PT[month];
    console.log(ui.banner());
    console.log();
    // Monthly stats
    const monthStats = fm.getStats(year, month);
    console.log(ui.statsBox({
        'Usuário': config.user.nome,
        'Mês atual': `${monthName} ${year}`,
        'AI Provider': `${config.ai.provider} (${config.ai.model})`,
        '': '',
        'Dias com daily': monthStats.daysWithDaily,
        'Entradas na daily': monthStats.totalDailyEntries,
        'Tasks concluídas': monthStats.totalTasks,
        'Bugs corrigidos': monthStats.totalBugs,
        'Itens pendentes': monthStats.pendingItems,
    }));
    // Year totals
    const yearStats = fm.getStats(year);
    if (yearStats.totalTasks > monthStats.totalTasks || yearStats.totalBugs > monthStats.totalBugs) {
        console.log();
        console.log(ui.header(`Acumulado ${year}`));
        console.log(ui.subheader(`Tasks: ${ui.bold(String(yearStats.totalTasks))}`));
        console.log(ui.subheader(`Bugs: ${ui.bold(String(yearStats.totalBugs))}`));
    }
    console.log();
}
//# sourceMappingURL=status.js.map