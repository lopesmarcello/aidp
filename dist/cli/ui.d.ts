export declare const ui: {
    banner(): string;
    header(text: string): string;
    subheader(text: string): string;
    ok(text: string): string;
    err(text: string): string;
    warn(text: string): string;
    info(text: string): string;
    dailyDate(date: string): string;
    dailyItem(text: string, category?: string, isPending?: boolean): string;
    table(headers: string[], rows: string[][]): string;
    statsBox(stats: Record<string, number | string>): string;
    severity(level?: string): string;
    primary: import("chalk").ChalkInstance;
    secondary: import("chalk").ChalkInstance;
    accent: import("chalk").ChalkInstance;
    success: import("chalk").ChalkInstance;
    error: import("chalk").ChalkInstance;
    dim: import("chalk").ChalkInstance;
    bold: import("chalk").ChalkInstance;
    muted: import("chalk").ChalkInstance;
};
//# sourceMappingURL=ui.d.ts.map