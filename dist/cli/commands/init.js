import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_CONFIG } from '../../config/defaults.js';
import { saveConfig } from '../../config/loader.js';
import { ui } from '../ui.js';
const DIRS = [
    '.aidp/cache',
    'dailys',
    'tasks',
    'bugs',
    'reports',
];
const GITIGNORE = `.aidp/.env
.aidp/cache/
node_modules/
`;
export async function initCommand(targetDir) {
    const root = targetDir || process.cwd();
    const configDir = path.join(root, '.aidp');
    console.log(ui.banner());
    console.log(ui.header('Inicializando projeto aidp-cli'));
    console.log();
    // Check if already initialized
    if (fs.existsSync(configDir)) {
        console.log(ui.warn('Projeto já inicializado neste diretório.'));
        console.log(ui.info('Use ' + ui.primary('aidp config') + ' para alterar configurações.'));
        return;
    }
    // Create directories
    for (const dir of DIRS) {
        const fullPath = path.join(root, dir);
        fs.mkdirSync(fullPath, { recursive: true });
        console.log(ui.ok(`Criado ${ui.dim(dir + '/')}`));
    }
    // Create config
    saveConfig(DEFAULT_CONFIG, root);
    console.log(ui.ok(`Criado ${ui.dim('.aidp/config.toml')}`));
    // Create .env template
    const envPath = path.join(configDir, '.env');
    const envContent = `# Adicione suas API keys aqui
# ANTHROPIC_API_KEY=sk-ant-...
# OPENAI_API_KEY=sk-...
# GROQ_API_KEY=gsk_...
`;
    fs.writeFileSync(envPath, envContent, 'utf-8');
    console.log(ui.ok(`Criado ${ui.dim('.aidp/.env')}`));
    // Create .gitignore
    const gitignorePath = path.join(root, '.gitignore');
    if (!fs.existsSync(gitignorePath)) {
        fs.writeFileSync(gitignorePath, GITIGNORE, 'utf-8');
        console.log(ui.ok(`Criado ${ui.dim('.gitignore')}`));
    }
    console.log();
    console.log(ui.success('Projeto inicializado com sucesso!'));
    console.log();
    console.log(ui.info('Próximos passos:'));
    console.log(ui.subheader(`Edite ${ui.primary('.aidp/config.toml')} com seu nome e preferências`));
    console.log(ui.subheader(`Adicione API keys em ${ui.primary('.aidp/.env')}`));
    console.log(ui.subheader(`Use ${ui.primary('aidp dailyadd "sua atividade"')} para começar`));
}
//# sourceMappingURL=init.js.map