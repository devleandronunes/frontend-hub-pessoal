import path from 'node:path';
import { defineConfig } from '@playwright/test';
import dotenv from 'dotenv';

// Credenciais do usuário de seed para o login() dos specs (tests/e2e/helpers.ts), lidas de um
// arquivo ignorado pelo git para não precisar passar E2E_USERNAME/E2E_PASSWORD a cada execução.
// Uma variável já definida no ambiente (shell, CI) continua valendo sobre o arquivo.
dotenv.config({ path: path.resolve(__dirname, '.env.e2e'), quiet: true });

export default defineConfig({
	testDir: './tests/e2e',
	globalSetup: 'tests/e2e/global-setup.ts',
	fullyParallel: false,
	// Os specs rodam contra o backend de dev, sem mocks (como no resto do frontend), e dividem o
	// mesmo banco: em paralelo, os testes que criam e apagam notas e pastas disputariam os dados.
	workers: 1,
	use: {
		baseURL: 'http://localhost:3000',
		// viewport: null faz a página usar o tamanho real da janela em vez de um viewport fixo --
		// necessário para o --start-maximized (abaixo) valer no modo --headed.
		viewport: null,
		launchOptions: {
			args: ['--start-maximized'],
		},
	},
	webServer: {
		command: 'npm run dev',
		url: 'http://localhost:3000',
		reuseExistingServer: true,
	},
});
