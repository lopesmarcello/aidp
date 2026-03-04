// aidp summary and aidp summaryby commands
import fs from 'node:fs';
import path from 'node:path';
import ora from 'ora';
import { FileManager } from '../../core/fileManager.js';
import { Indexer } from '../../core/indexer.js';
import { findProjectRoot, loadConfig } from '../../config/loader.js';
import { ui } from '../ui.js';
import { getCurrentDate, MONTHS_PT, getMonthFilename } from '../../config/defaults.js';
import { getAvailableProvider } from '../../ai/provider.js';
import { buildSummaryPrompt } from '../../ai/prompts.js';
import { deduplicateDailyItems, aiDeduplicateCandidates } from '../../core/indexer.js';
// ─── summary ──────────────────────────────────────────────────────────────────
export async function summaryCommand(opts) {
    const root = findProjectRoot();
    const config = loadConfig(root);
    const fm = new FileManager(root);
    const { year: cy, month: cm } = getCurrentDate();
    const year = opts.ano ? parseInt(opts.ano, 10) : cy;
    const month = opts.mes ? parseInt(opts.mes, 10) : cm;
    const monthName = MONTHS_PT[month];
    const period = `${monthName.charAt(0).toUpperCase() + monthName.slice(1)} ${year}`;
    console.log(ui.banner());
    console.log();
    const daily = fm.readDaily(year, month);
    const tasks = fm.readTasks(year, month);
    const bugs = fm.readBugs(year, month);
    const totalItems = (daily?.entries.reduce((s, e) => s + e.items.length, 0) ?? 0)
        + tasks.length + bugs.length;
    if (totalItems === 0) {
        console.log(ui.warn(`Nenhuma atividade encontrada para ${period}.`));
        console.log(ui.info('Use `aidp dailyadd`, `aidp taskadd` ou `aidp bugadd` para registrar atividades.'));
        return;
    }
    // Deduplication
    const indexer = new Indexer(root, fm);
    const cache = indexer.buildIndex();
    const dedup = deduplicateDailyItems(daily?.entries ?? [], cache);
    const spinner = ora('Gerando resumo com IA...').start();
    let provider;
    try {
        provider = await getAvailableProvider(config);
    }
    catch {
        spinner.stop();
        console.log(ui.err('Provider de IA não disponível.'));
        console.log(ui.info('Configure uma API key em .aidp/.env:'));
        console.log(ui.info('  GROQ_API_KEY=sua_chave   (gratuito em console.groq.com)'));
        return;
    }
    // AI deduplication for candidates
    const aiLinked = await aiDeduplicateCandidates(dedup.candidates, provider, cache);
    if (aiLinked.length > 0) {
        indexer.saveConfirmedLinks(aiLinked.map(l => ({ entryId: l.entryId, dailyPath: `dailys/${year}/${getMonthFilename(month)}.md` })), cache);
    }
    const allLinked = [...dedup.linked, ...aiLinked];
    const summaryData = {
        period,
        userName: config.user.nome,
        dailyEntries: daily?.entries ?? [],
        tasks,
        bugs,
        deduplicatedCount: {
            linkedTasks: allLinked.filter(l => l.entryId?.startsWith('TASK')).length,
            linkedBugs: allLinked.filter(l => l.entryId?.startsWith('BUG')).length,
            dailyOnlyItems: dedup.unlinked.length,
            totalUnique: tasks.length + bugs.length + dedup.unlinked.length,
        },
    };
    try {
        const messages = buildSummaryPrompt(summaryData);
        const response = await provider.complete(messages, { temperature: 0.6, maxTokens: 3000 });
        spinner.stop();
        console.log(ui.header(`Resumo — ${period}`));
        console.log(ui.subheader(`Provider: ${response.provider} (${response.model})`));
        if (response.tokensUsed) {
            console.log(ui.subheader(`Tokens usados: ${response.tokensUsed}`));
        }
        console.log();
        console.log(response.content);
        // Save report
        const reportDir = path.join(root, 'reports', String(year));
        if (!fs.existsSync(reportDir))
            fs.mkdirSync(reportDir, { recursive: true });
        const reportPath = path.join(reportDir, `${getMonthFilename(month)}.md`);
        const reportContent = `# Resumo — ${period}\n\n> Gerado por aidp com ${response.provider} (${response.model})\n\n${response.content}\n`;
        fs.writeFileSync(reportPath, reportContent, 'utf-8');
        console.log();
        console.log(ui.ok(`Relatório salvo em: ${path.relative(root, reportPath)}`));
        console.log();
    }
    catch (err) {
        spinner.stop();
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('API_KEY') || msg.includes('Nenhum provider')) {
            console.log(ui.err('Provider de IA não disponível.'));
            console.log(ui.info('Configure uma API key em .aidp/.env:'));
            console.log(ui.info('  GROQ_API_KEY=sua_chave   (gratuito em console.groq.com)'));
            console.log(ui.info('  ANTHROPIC_API_KEY=sua_chave'));
            console.log(ui.info('  OPENAI_API_KEY=sua_chave'));
        }
        else {
            console.log(ui.err(`Erro ao gerar resumo: ${msg}`));
        }
    }
}
// ─── summaryby ────────────────────────────────────────────────────────────────
export async function summaryByCommand(tipo, referencia) {
    const root = findProjectRoot();
    const config = loadConfig(root);
    const fm = new FileManager(root);
    const { year: cy, month: cm, day: cd } = getCurrentDate();
    let period = '';
    let dailyEntries = [];
    let tasks = [];
    let bugs = [];
    let reportFileName = '';
    let reportSubDir = '';
    switch (tipo) {
        case 'week': {
            // Parse reference date or use today
            const ref = referencia ? new Date(referencia) : new Date(cy, cm - 1, cd);
            const dow = ref.getDay(); // 0=sun
            const diffToMon = (dow === 0 ? -6 : 1 - dow);
            const monday = new Date(ref);
            monday.setDate(ref.getDate() + diffToMon);
            const sunday = new Date(monday);
            sunday.setDate(monday.getDate() + 6);
            const weekNum = getWeekNumber(monday);
            period = `Semana ${weekNum} (${formatDatePt(monday)} – ${formatDatePt(sunday)})`;
            reportFileName = `semana-${String(weekNum).padStart(2, '0')}.md`;
            reportSubDir = String(monday.getFullYear());
            // Collect entries for each day of the week
            const yearMonth = new Map();
            for (let d = new Date(monday); d <= sunday; d.setDate(d.getDate() + 1)) {
                const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
                yearMonth.set(key, true);
            }
            for (const [key] of yearMonth) {
                const [y, m] = key.split('-').map(Number);
                const daily = fm.readDaily(y, m);
                if (daily) {
                    // Filter entries within the week
                    for (const entry of daily.entries) {
                        const entryDate = parseDatePt(entry.date);
                        if (entryDate && entryDate >= monday && entryDate <= sunday) {
                            dailyEntries.push(entry);
                        }
                    }
                    tasks.push(...fm.readTasks(y, m));
                    bugs.push(...fm.readBugs(y, m));
                }
            }
            break;
        }
        case 'month': {
            let year = cy;
            let month = cm;
            if (referencia) {
                const parts = referencia.split('-');
                year = parseInt(parts[0], 10);
                month = parseInt(parts[1], 10);
            }
            await summaryCommand({ mes: String(month), ano: String(year) });
            return;
        }
        case 'year': {
            const year = referencia ? parseInt(referencia, 10) : cy;
            period = `Ano ${year}`;
            reportFileName = 'anual.md';
            reportSubDir = String(year);
            tasks = fm.readAllTasks(year);
            bugs = fm.readAllBugs(year);
            for (let m = 1; m <= 12; m++) {
                const daily = fm.readDaily(year, m);
                if (daily)
                    dailyEntries.push(...daily.entries);
            }
            break;
        }
        default:
            console.log(ui.err(`Tipo inválido: "${tipo}". Use: week, month, year`));
            return;
    }
    const totalItems = dailyEntries.reduce((s, e) => s + e.items.length, 0) + tasks.length + bugs.length;
    if (totalItems === 0) {
        console.log(ui.banner());
        console.log();
        console.log(ui.warn(`Nenhuma atividade encontrada para ${period}.`));
        return;
    }
    const indexer = new Indexer(root, fm);
    const cache = indexer.buildIndex();
    const dedup = deduplicateDailyItems(dailyEntries, cache);
    const summaryData = {
        period,
        userName: config.user.nome,
        dailyEntries,
        tasks,
        bugs,
        deduplicatedCount: {
            linkedTasks: dedup.linked.filter(l => l.entryId?.startsWith('TASK')).length,
            linkedBugs: dedup.linked.filter(l => l.entryId?.startsWith('BUG')).length,
            dailyOnlyItems: dedup.unlinked.length,
            totalUnique: tasks.length + bugs.length + dedup.unlinked.length,
        },
    };
    console.log(ui.banner());
    console.log();
    const spinner = ora(`Gerando resumo de ${period}...`).start();
    try {
        const provider = await getAvailableProvider(config);
        const messages = buildSummaryPrompt(summaryData);
        const response = await provider.complete(messages, { temperature: 0.6, maxTokens: 3000 });
        spinner.stop();
        console.log(ui.header(`Resumo — ${period}`));
        console.log(ui.subheader(`Provider: ${response.provider} (${response.model})`));
        if (response.tokensUsed)
            console.log(ui.subheader(`Tokens usados: ${response.tokensUsed}`));
        console.log();
        console.log(response.content);
        const reportDir = path.join(root, 'reports', reportSubDir);
        if (!fs.existsSync(reportDir))
            fs.mkdirSync(reportDir, { recursive: true });
        const reportPath = path.join(reportDir, reportFileName);
        const reportContent = `# Resumo — ${period}\n\n> Gerado por aidp com ${response.provider} (${response.model})\n\n${response.content}\n`;
        fs.writeFileSync(reportPath, reportContent, 'utf-8');
        console.log();
        console.log(ui.ok(`Relatório salvo em: ${path.relative(root, reportPath)}`));
        console.log();
    }
    catch (err) {
        spinner.stop();
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('API_KEY') || msg.includes('Nenhum provider')) {
            console.log(ui.err('Provider de IA não disponível.'));
            console.log(ui.info('Configure uma API key em .aidp/.env'));
        }
        else {
            console.log(ui.err(`Erro ao gerar resumo: ${msg}`));
        }
    }
}
// ─── Helpers ──────────────────────────────────────────────────────────────────
function getWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}
function formatDatePt(date) {
    return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
}
function parseDatePt(dateStr) {
    // Format: DD/MM/YY
    const parts = dateStr.split('/');
    if (parts.length !== 3)
        return null;
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const year = 2000 + parseInt(parts[2], 10);
    return new Date(year, month, day);
}
//# sourceMappingURL=summary.js.map