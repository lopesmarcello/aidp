import chalk from 'chalk';
import boxen from 'boxen';
import Table from 'cli-table3';
// ─── Brand Colors ─────────────────────────────────────────
const brand = {
    primary: chalk.hex('#7C3AED'), // purple
    secondary: chalk.hex('#06B6D4'), // cyan
    accent: chalk.hex('#F59E0B'), // amber
    success: chalk.hex('#10B981'), // green
    error: chalk.hex('#EF4444'), // red
    dim: chalk.gray,
    bold: chalk.bold,
    muted: chalk.hex('#9CA3AF'),
};
export const ui = {
    ...brand,
    // ─── Header / Banner ─────────────────────────────────────
    banner() {
        const logo = brand.primary.bold('  aidp');
        const tag = brand.dim(' — AI-powered Individual Development Process');
        return boxen(`${logo}${tag}`, {
            padding: { top: 0, bottom: 0, left: 1, right: 1 },
            borderColor: '#7C3AED',
            borderStyle: 'round',
            dimBorder: true,
        });
    },
    header(text) {
        return `\n${brand.primary.bold('▸')} ${brand.bold(text)}`;
    },
    subheader(text) {
        return `  ${brand.secondary('◦')} ${text}`;
    },
    // ─── Status Messages ─────────────────────────────────────
    ok(text) {
        return `  ${brand.success('✓')} ${text}`;
    },
    err(text) {
        return `  ${brand.error('✗')} ${text}`;
    },
    warn(text) {
        return `  ${brand.accent('!')} ${text}`;
    },
    info(text) {
        return `  ${brand.secondary('ℹ')} ${text}`;
    },
    // ─── Daily Display ────────────────────────────────────────
    dailyDate(date) {
        return `\n  ${brand.accent.bold(date)}`;
    },
    dailyItem(text, category, isPending) {
        const bullet = isPending ? brand.accent('→') : brand.dim('•');
        const cat = category ? brand.secondary(`[${category}]`) + ' ' : '';
        const prefix = isPending ? brand.accent('pendente: ') : '';
        return `    ${bullet} ${cat}${prefix}${text}`;
    },
    // ─── Tables ───────────────────────────────────────────────
    table(headers, rows) {
        const t = new Table({
            head: headers.map(h => brand.primary.bold(h)),
            style: { head: [], border: ['gray'] },
            chars: {
                'top': '─', 'top-mid': '┬', 'top-left': '┌', 'top-right': '┐',
                'bottom': '─', 'bottom-mid': '┴', 'bottom-left': '└', 'bottom-right': '┘',
                'left': '│', 'left-mid': '├', 'mid': '─', 'mid-mid': '┼',
                'right': '│', 'right-mid': '┤', 'middle': '│',
            },
        });
        rows.forEach(r => t.push(r));
        return t.toString();
    },
    // ─── Stats Box ────────────────────────────────────────────
    statsBox(stats) {
        const lines = Object.entries(stats).map(([key, val]) => {
            const label = brand.muted(key.padEnd(20));
            const value = typeof val === 'number' ? brand.bold(String(val)) : brand.bold(val);
            return `  ${label} ${value}`;
        });
        return boxen(lines.join('\n'), {
            padding: { top: 0, bottom: 0, left: 1, right: 1 },
            borderColor: '#06B6D4',
            borderStyle: 'round',
            dimBorder: true,
            title: brand.secondary.bold(' status '),
            titleAlignment: 'left',
        });
    },
    // ─── Severity Badge ───────────────────────────────────────
    severity(level) {
        switch (level) {
            case 'critica': return chalk.bgRed.white.bold(' CRÍTICA ');
            case 'alta': return chalk.bgYellow.black.bold(' ALTA ');
            case 'media': return chalk.bgCyan.black(' MÉDIA ');
            case 'baixa': return chalk.bgGray.white(' BAIXA ');
            default: return brand.dim('—');
        }
    },
};
//# sourceMappingURL=ui.js.map