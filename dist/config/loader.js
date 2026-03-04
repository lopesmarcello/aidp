import fs from 'node:fs';
import path from 'node:path';
import toml from 'toml';
import dotenv from 'dotenv';
import { DEFAULT_CONFIG } from './defaults.js';
const CONFIG_DIR = '.aidp';
const CONFIG_FILE = 'config.toml';
const ENV_FILE = '.env';
export function findProjectRoot(startDir) {
    let dir = startDir || process.cwd();
    while (dir !== path.dirname(dir)) {
        if (fs.existsSync(path.join(dir, CONFIG_DIR))) {
            return dir;
        }
        dir = path.dirname(dir);
    }
    // Default to cwd if no project root found
    return process.cwd();
}
export function getConfigDir(root) {
    return path.join(root, CONFIG_DIR);
}
export function loadConfig(root) {
    const projectRoot = root || findProjectRoot();
    const configPath = path.join(projectRoot, CONFIG_DIR, CONFIG_FILE);
    const envPath = path.join(projectRoot, CONFIG_DIR, ENV_FILE);
    // Load .env if exists
    if (fs.existsSync(envPath)) {
        dotenv.config({ path: envPath });
    }
    // Load config.toml if exists
    if (fs.existsSync(configPath)) {
        try {
            const raw = fs.readFileSync(configPath, 'utf-8');
            const parsed = toml.parse(raw);
            return deepMerge(DEFAULT_CONFIG, parsed);
        }
        catch (err) {
            console.error(`Erro ao ler ${configPath}:`, err);
        }
    }
    return { ...DEFAULT_CONFIG };
}
export function saveConfig(config, root) {
    const configDir = getConfigDir(root);
    if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
    }
    const tomlContent = generateToml(config);
    fs.writeFileSync(path.join(configDir, CONFIG_FILE), tomlContent, 'utf-8');
}
function generateToml(obj, prefix = '') {
    let result = '';
    const simple = [];
    const tables = [];
    for (const [key, value] of Object.entries(obj)) {
        if (value && typeof value === 'object' && !Array.isArray(value)) {
            tables.push([key, value]);
        }
        else {
            simple.push(formatTomlValue(key, value));
        }
    }
    if (simple.length > 0) {
        if (prefix)
            result += `[${prefix}]\n`;
        result += simple.join('\n') + '\n\n';
    }
    for (const [key, value] of tables) {
        const fullKey = prefix ? `${prefix}.${key}` : key;
        result += generateToml(value, fullKey);
    }
    return result;
}
function formatTomlValue(key, value) {
    if (typeof value === 'string')
        return `${key} = "${value}"`;
    if (typeof value === 'boolean')
        return `${key} = ${value}`;
    if (typeof value === 'number')
        return `${key} = ${value}`;
    if (Array.isArray(value))
        return `${key} = [${value.map(v => `"${v}"`).join(', ')}]`;
    return `${key} = "${value}"`;
}
function deepMerge(target, source) {
    const output = { ...target };
    for (const key of Object.keys(source)) {
        if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
            output[key] = deepMerge(target[key] || {}, source[key]);
        }
        else {
            output[key] = source[key];
        }
    }
    return output;
}
//# sourceMappingURL=loader.js.map