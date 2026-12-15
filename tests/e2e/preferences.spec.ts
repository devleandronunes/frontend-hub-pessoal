import { expect, test } from '@playwright/test';
import { login } from './helpers';

//========================================
// PADRÕES
//========================================
// Sem nada salvo, a tela abre no tema
// escuro e em en-US.
//========================================

test('abre no tema escuro e em inglês', async ({ page }) => {
	await page.goto('/login');

	await expect(page.locator('html')).toHaveClass(/dark/);
	await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
	await expect(page.getByText('Login to your account', { exact: true })).toBeVisible();
});

//========================================
// TROCA E PERSISTÊNCIA
//========================================
// Troca tema e idioma no login e confere
// que os dois continuam depois de
// recarregar e de entrar.
//========================================

test('troca o tema e o idioma e lembra a escolha', async ({ page }) => {
	await page.goto('/login');
	await page.getByRole('button', { name: 'Switch to light theme' }).click();
	await page.getByRole('button', { name: 'Mudar para português' }).click();

	await expect(page.locator('html')).not.toHaveClass(/dark/);
	await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
	await expect(page.getByText('Entre na sua conta')).toBeVisible();

	await page.reload();

	await expect(page.locator('html')).not.toHaveClass(/dark/);
	await expect(page.getByText('Entre na sua conta')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Mudar para o tema escuro' })).toBeVisible();
});

//========================================
// MENSAGENS DA API EM PORTUGUÊS
//========================================
// A API responde em português com um código;
// a tela mostra o texto no idioma
// escolhido.
//========================================

test('mostra em português o erro devolvido pela API', async ({ page }) => {
	await login(page);
	await page.getByRole('button', { name: 'Mudar para português' }).click();

	const title = `Nota repetida ${Date.now()}`;

	for (let attempt = 0; attempt < 2; attempt++) {
		await page.getByRole('button', { name: 'Nova nota' }).click();
		await page.getByLabel('Nome', { exact: true }).fill(title);
		await page.keyboard.press('Enter');
		await expect(page).toHaveURL(/\/notes\/[\w-]+/);
	}

	await expect(page.getByText('Já existe uma nota com este título na mesma pasta.')).toBeVisible();
});
