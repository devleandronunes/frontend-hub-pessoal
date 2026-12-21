import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { dayColumn, openCalendar } from './helpers';

const WEEK = '/calendar?date=2026-12-18';

test.describe('tablet', () => {
	test.use({ viewport: { width: 768, height: 1024 } });

	test('usa a barra lateral compacta e põe o painel do dia abaixo da grade', async ({ page }) => {
		await openCalendar(page, WEEK);

		const sidebar = page.locator('aside').first();
		expect((await sidebar.boundingBox())?.width).toBe(64);

		const grid = page.getByRole('region', { name: 'Weekly schedule' });
		const panel = page.getByRole('complementary', { name: 'Day details' });
		const gridBox = await grid.boundingBox();
		const panelBox = await panel.boundingBox();

		expect(gridBox && panelBox && panelBox.y >= gridBox.y + gridBox.height).toBe(true);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			768,
		);
	});

	test('mostra as sete colunas sem rolagem horizontal e abre o detalhe do item', async ({
		page,
	}) => {
		await openCalendar(page, WEEK);

		await expect(dayColumn(page, '2026-12-14')).toBeVisible();
		await expect(dayColumn(page, '2026-12-20')).toBeVisible();

		await dayColumn(page, '2026-12-18')
			.getByRole('button', { name: /^Trabalhar, / })
			.click();
		await expect(page.getByRole('region', { name: 'Trabalhar' })).toBeVisible();
	});
});

test.describe('mobile', () => {
	test.use({ viewport: { width: 375, height: 812 } });

	test('troca a barra lateral pela barra de abas inferior', async ({ page }) => {
		await openCalendar(page, WEEK);

		const nav = page.getByRole('navigation', { name: 'Main navigation' });
		await expect(nav).toBeVisible();
		await expect(nav.getByRole('link', { name: 'Calendar' })).toHaveAttribute(
			'aria-current',
			'page',
		);
		await expect(nav.getByRole('link', { name: 'Notes' })).toBeVisible();
	});

	test('mostra um dia por vez, com ponto nos dias que têm itens', async ({ page }) => {
		await openCalendar(page, WEEK);

		const strip = page.getByRole('group', { name: 'Days of the week' });
		await expect(strip.getByRole('button')).toHaveCount(7);
		await expect(strip.getByRole('button', { name: 'Friday 18, has items' })).toHaveAttribute(
			'aria-pressed',
			'true',
		);
		await expect(strip.getByRole('button', { name: 'Sunday 20' })).toBeVisible();

		const timeline = page.getByRole('region', { name: 'Schedule of the day' });
		await expect(timeline.getByRole('button', { name: /^Trabalhar, / })).toBeVisible();

		await strip.getByRole('button', { name: 'Sunday 20' }).click();
		await expect(page.getByText('Free day')).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			375,
		);
	});

	test('muda de semana ao arrastar a faixa de dias para o lado', async ({ page }) => {
		await openCalendar(page, WEEK);

		const strip = page.getByRole('group', { name: 'Days of the week' });
		const box = await strip.boundingBox();
		if (!box) {
			throw new Error('faixa de dias não encontrada');
		}

		await page.mouse.move(box.x + box.width - 20, box.y + box.height / 2);
		await page.mouse.down();
		await page.mouse.move(box.x + 20, box.y + box.height / 2, { steps: 5 });
		await page.mouse.up();

		await expect(page).toHaveURL(/date=2026-12-25/);
		await expect(strip.getByRole('button', { name: /Friday 25/ })).toBeVisible();
	});

	test('abre o detalhe numa folha inferior e fecha com o botão', async ({ page }) => {
		await openCalendar(page, WEEK);

		await page
			.getByRole('region', { name: 'Schedule of the day' })
			.getByRole('button', { name: /^Trabalhar, / })
			.click();

		const sheet = page.getByRole('dialog', { name: 'Day details' });
		await expect(sheet.getByRole('region', { name: 'Trabalhar' })).toBeVisible();

		await sheet.getByRole('button', { name: 'Close', exact: true }).click();
		await expect(sheet).toHaveCount(0);
	});

	test('fecha a folha ao arrastar a alça para baixo', async ({ page }) => {
		await openCalendar(page, WEEK);

		await page
			.getByRole('region', { name: 'Schedule of the day' })
			.getByRole('button', { name: /^Trabalhar, / })
			.click();

		const handle = page.getByRole('button', { name: 'Drag down to close' });
		const box = await handle.boundingBox();
		if (!box) {
			throw new Error('alça não encontrada');
		}

		await page.mouse.move(box.x + box.width / 2, box.y + 5);
		await page.mouse.down();
		await page.mouse.move(box.x + box.width / 2, box.y + 160, { steps: 5 });
		await page.mouse.up();

		await expect(page.getByRole('dialog', { name: 'Day details' })).toHaveCount(0);
	});

	test('não oferece criar item e avisa que a edição é para telas maiores', async ({ page }) => {
		await openCalendar(page, WEEK);

		await expect(page.getByRole('button', { name: 'New item' })).toHaveCount(0);
		await expect(page.getByRole('link', { name: 'Routines' })).toHaveCount(0);

		await page
			.getByRole('region', { name: 'Schedule of the day' })
			.getByRole('button', { name: /^Trabalhar, / })
			.click();
		await page.getByRole('button', { name: 'Edit', exact: true }).click();

		await expect(page.getByText('Available on larger screens')).toBeVisible();
		await page.getByRole('button', { name: 'Back to the calendar' }).click();
		await expect(page.getByRole('region', { name: 'Trabalhar' })).toBeVisible();
	});

	test('a tela de rotinas mostra o aviso e volta ao calendário na mesma data', async ({ page }) => {
		await openCalendar(page, '/calendar/routines?date=2026-12-18');

		await expect(page.getByText('Available on larger screens')).toBeVisible();
		await page.getByRole('link', { name: 'Back to the calendar' }).click();
		await expect(page).toHaveURL(/\/calendar\?date=2026-12-18/);
	});

	test('a tela do dia não tem violações graves de acessibilidade', async ({ page }) => {
		await openCalendar(page, WEEK);
		await expect(page.getByRole('region', { name: 'Schedule of the day' })).toBeVisible();

		const results = await new AxeBuilder({ page }).analyze();
		expect(
			results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
		).toEqual([]);
	});
});

test.describe('tema claro', () => {
	test.beforeEach(async ({ page }) => {
		await page.addInitScript(() => localStorage.setItem('hub-pessoal:theme', 'light'));
	});

	test('a semana e o detalhe passam na checagem de contraste', async ({ page }) => {
		await openCalendar(page, WEEK);
		await expect(page.locator('html')).not.toHaveClass(/dark/);

		await dayColumn(page, '2026-12-18')
			.getByRole('button', { name: /^Trabalhar, / })
			.click();
		await expect(page.getByRole('region', { name: 'Trabalhar' })).toBeVisible();

		const results = await new AxeBuilder({ page }).analyze();
		expect(
			results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
		).toEqual([]);
	});

	test('o detalhe com tarefa e nota ligada passa na checagem de contraste', async ({ page }) => {
		await openCalendar(page, WEEK);

		await dayColumn(page, '2026-12-18')
			.getByRole('button', { name: /^Estudar C#, / })
			.click();
		await expect(page.getByRole('link', { name: /Open note/ })).toBeVisible();

		const results = await new AxeBuilder({ page }).analyze();
		expect(
			results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
		).toEqual([]);
	});

	test('a tela de rotinas passa na checagem de contraste', async ({ page }) => {
		await openCalendar(page, '/calendar/routines?date=2026-12-18');
		await expect(page.getByRole('article', { name: 'Rotina A' })).toBeVisible();

		const results = await new AxeBuilder({ page }).analyze();
		expect(
			results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
		).toEqual([]);
	});
});
