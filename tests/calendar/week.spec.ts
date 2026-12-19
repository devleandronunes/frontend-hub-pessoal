import { expect, test } from '@playwright/test';
import { dayColumn, openCalendar, TODAY } from './helpers';
import { installMockApi } from './mock/install';

test('abre a semana de hoje com o dia selecionado e a linha "agora"', async ({ page }) => {
	await openCalendar(page);

	await expect(page.getByRole('heading', { name: 'Calendar', level: 1 })).toBeVisible();
	await expect(page.getByText('Rotina A · in effect')).toBeVisible();
	await expect(page.getByText('12/14 onwards · Week 51')).toBeVisible();
	await expect(page.getByRole('button', { name: /^Fri/ })).toHaveAttribute('aria-current', 'date');
	await expect(page.getByTestId('now-line')).toHaveCount(1);
	await expect(page.getByRole('heading', { name: 'Friday · 12/18' })).toBeVisible();
	await expect(
		dayColumn(page, '2026-12-18').getByRole('button', { name: 'Estudar C#, 09:00 to 10:00' }),
	).toContainText('P2 da F2 do M2');
	await expect(
		dayColumn(page, '2026-12-18').getByRole('button', { name: 'Trabalhar, 10:30 to 17:00' }),
	).toContainText('3 activities');
});

test('navega entre semanas e dias pela URL sem recarregar a página', async ({ page }) => {
	await openCalendar(page);
	await page.evaluate(() => {
		(window as unknown as { marker: string }).marker = 'same-page';
	});

	await page.getByRole('button', { name: 'Next week' }).click();
	await expect(page).toHaveURL(/date=2026-12-25/);
	await expect(page.getByText('Week 52')).toBeVisible();

	await page.getByRole('button', { name: 'Previous week' }).click();
	await page.getByRole('button', { name: 'Previous week' }).click();
	await expect(page).toHaveURL(/date=2026-12-11/);
	await expect(page.getByText('No routine in effect · Week 50')).toBeVisible();

	await page.getByRole('button', { name: 'Today' }).click();
	await expect(page).toHaveURL(/date=2026-12-18/);
	await expect(page.getByText('Week 51')).toBeVisible();
	await expect(page.getByTestId('now-line')).toHaveCount(1);

	expect(await page.evaluate(() => (window as unknown as { marker: string }).marker)).toBe(
		'same-page',
	);
});

test('abre a data pedida na URL e seleciona o dia pelo cabeçalho', async ({ page }) => {
	await openCalendar(page, '/calendar?date=2026-12-16');

	await expect(page.getByRole('heading', { name: 'Wednesday · 12/16' })).toBeVisible();

	await page.getByRole('button', { name: /^Thu/ }).click();
	await expect(page).toHaveURL(/date=2026-12-17/);
	await expect(page.getByRole('heading', { name: 'Thursday · 12/17' })).toBeVisible();
});

test('mostra "Dia livre" no domingo', async ({ page }) => {
	await openCalendar(page, '/calendar?date=2026-12-20');

	await expect(page.getByText('Free day')).toBeVisible();
	await expect(page.getByText('Nothing is scheduled for this day.')).toBeVisible();
});

test('mostra o ponto de alterado só neste dia e o aviso de fora da janela', async ({ page }) => {
	const api = await openCalendar(page);
	api.state.items.push({
		id: 'item-night',
		routineId: 'routine-a',
		name: 'Leitura',
		startTime: '21:00',
		endTime: '22:00',
		days: ['Friday'],
		kind: 'Task',
		activities: [],
	});
	await page.reload();

	await expect(page.getByText('+1 outside the window')).toBeVisible();

	await page.goto('/calendar?date=2026-12-17');
	await expect(
		dayColumn(page, '2026-12-17').getByRole('button', { name: 'Trabalhar, 11:00 to 17:00' }),
	).toBeVisible();
	await expect(page.getByRole('img', { name: 'Changed only on this day' })).toHaveCount(1);
});

test('mostra o carregamento e depois a semana', async ({ page }) => {
	const api = await installMockApi(page);
	api.delayMs = 800;
	await page.clock.setFixedTime(new Date(TODAY));
	await page.goto('/calendar');

	await expect(page.locator('[aria-busy="true"]').first()).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Friday · 12/18' })).toBeVisible();
	await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
});

test('mostra o erro de conexão e recupera com "Tentar novamente"', async ({ page }) => {
	const api = await installMockApi(page);
	api.offline = true;
	await page.clock.setFixedTime(new Date(TODAY));
	await page.goto('/calendar');

	await expect(page.getByText("Couldn't reach the server")).toBeVisible();

	api.offline = false;
	await page.getByRole('button', { name: 'Try again' }).click();
	await expect(page.getByText("Couldn't reach the server")).toBeHidden();
	await expect(page.getByRole('heading', { name: 'Friday · 12/18' })).toBeVisible();
});

test('mostra os textos em português quando o idioma é pt-BR', async ({ page }) => {
	await page.addInitScript(() => {
		window.localStorage.setItem('hub-pessoal:locale', 'pt-BR');
	});
	await openCalendar(page);

	await expect(page.getByRole('heading', { name: 'Calendário', level: 1 })).toBeVisible();
	await expect(page.getByText('Rotina A · vigente')).toBeVisible();
	await expect(page.getByText('14/12 em diante · Semana 51')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Sexta-feira · 18/12' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Hoje' })).toBeVisible();
});
