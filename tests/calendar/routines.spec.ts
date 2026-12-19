import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { openCalendar } from './helpers';
import { createSeed } from './mock/state';

const PATH = '/calendar/routines?date=2026-12-18';

function card(page: import('@playwright/test').Page, name: string) {
	return page.getByRole('article', { name });
}

test('abre a tela pelo botão "Rotinas" e volta à semana na mesma data', async ({ page }) => {
	await openCalendar(page, '/calendar?date=2026-12-18');
	await page.getByRole('link', { name: 'Routines' }).click();

	await expect(page).toHaveURL(/\/calendar\/routines\?date=2026-12-18/);
	await expect(page.getByRole('heading', { name: 'Routines', level: 1 })).toBeVisible();

	await page.getByRole('link', { name: 'Back to the week' }).click();
	await expect(page).toHaveURL(/\/calendar\?date=2026-12-18/);
	await expect(page.getByRole('heading', { name: 'Friday · 12/18' })).toBeVisible();
});

test('mostra a rotina vigente com período, resumo e a linha do tempo', async ({ page }) => {
	await openCalendar(page, PATH, createSeed('2026-12-23'));

	const rotinaA = card(page, 'Rotina A');
	await expect(rotinaA.getByText('In effect')).toBeVisible();
	await expect(rotinaA.getByText('12/14 to 12/23')).toBeVisible();
	await expect(rotinaA.getByText('3 items · Mon to Sat')).toBeVisible();
	await expect(rotinaA.getByRole('link', { name: 'View week' })).toHaveAttribute(
		'href',
		'/calendar?date=2026-12-14',
	);
	await expect(page.getByRole('region', { name: 'Routine timeline' })).toBeVisible();
	await expect(page.getByTestId('timeline-today')).toBeVisible();
});

test('cria a Rotina B agendada e ela aparece na linha do tempo', async ({ page }) => {
	const api = await openCalendar(page, PATH, createSeed('2026-12-23'));
	await page.getByRole('button', { name: 'New routine' }).click();

	const dialog = page.getByRole('alertdialog');
	await expect(dialog.getByLabel('Name')).toHaveValue('Rotina B');
	await expect(dialog.getByLabel('Start date')).toHaveValue('2026-12-24');
	await dialog.getByRole('button', { name: 'Save' }).click();

	await expect(card(page, 'Rotina B').getByText('Scheduled')).toBeVisible();
	await expect(card(page, 'Rotina B').getByText('12/24 onwards')).toBeVisible();
	await expect(
		page
			.getByRole('region', { name: 'Routine timeline' })
			.getByRole('button', { name: /Rotina B/ }),
	).toBeVisible();
	expect(api.state.routines.map((routine) => routine.name)).toEqual(['Rotina A', 'Rotina B']);
});

test('recusa a vigência que sobrepõe outra e nomeia a rotina em conflito', async ({ page }) => {
	const api = await openCalendar(page, PATH, createSeed('2026-12-23'));
	await page.getByRole('button', { name: 'New routine' }).click();

	const dialog = page.getByRole('alertdialog');
	await dialog.getByLabel('Start date').fill('2026-12-20');
	await expect(dialog.getByText('Overlaps Rotina A (12/14 to 12/23).')).toBeVisible();
	await dialog.getByRole('button', { name: 'Save' }).click();

	expect(api.requests.some((request) => request.method === 'POST')).toBe(false);
});

test('mostra o erro do servidor quando a API recusa a vigência', async ({ page }) => {
	const api = await openCalendar(page, PATH, createSeed('2026-12-23'));
	await page.getByRole('button', { name: 'New routine' }).click();

	api.failPattern = /POST \/routines/;
	api.failStatus = 400;
	api.failCode = 'routine_overlap';
	const dialog = page.getByRole('alertdialog');
	await dialog.getByRole('button', { name: 'Save' }).click();

	await expect(
		dialog.getByText('Another routine already covers part of this period.'),
	).toBeVisible();
});

test('duplica a rotina com todos os itens e lista as mudanças em relação à anterior', async ({
	page,
}) => {
	const api = await openCalendar(page, PATH, createSeed('2026-12-23'));
	await card(page, 'Rotina A').getByRole('button', { name: 'Duplicate' }).click();

	const dialog = page.getByRole('alertdialog');
	await expect(dialog.getByText('Duplicate Rotina A')).toBeVisible();
	await dialog.getByRole('button', { name: 'Save' }).click();

	await expect(card(page, 'Rotina B').getByText('3 items · Mon to Sat')).toBeVisible();

	const routineB = api.state.routines.find((routine) => routine.name === 'Rotina B');
	const study = api.state.items.find(
		(item) => item.routineId === routineB?.id && item.name === 'Estudar C#',
	);
	if (study) {
		study.startTime = '08:00';
	}
	api.state.items = api.state.items.filter(
		(item) => !(item.routineId === routineB?.id && item.name === 'Faculdade'),
	);
	api.state.items.push({
		id: 'item-guitar',
		routineId: routineB?.id ?? '',
		name: 'Guitarra',
		startTime: '19:00',
		endTime: '20:00',
		days: ['Monday'],
		kind: 'Task',
		activities: [],
	});
	await page.reload();

	await card(page, 'Rotina B').getByRole('button', { name: 'Rotina B' }).click();
	const changes = page.getByRole('region', { name: 'Changes in Rotina B from Rotina A' });
	await expect(
		changes
			.getByRole('listitem')
			.filter({ hasText: 'Estudar C#: 09:00–10:00 Mon to Fri → 08:00–10:00 Mon to Fri' }),
	).toBeVisible();
	await expect(
		changes.getByRole('listitem').filter({ hasText: 'Guitarra (19:00–20:00 Mon)' }),
	).toBeVisible();
	await expect(changes.getByRole('listitem').filter({ hasText: 'Faculdade' })).toBeVisible();
	await expect(changes.getByRole('img', { name: 'Changed' })).toHaveText('~');
	await expect(changes.getByRole('img', { name: 'Added' })).toHaveText('+');
	await expect(changes.getByRole('img', { name: 'Removed' })).toHaveText('−');
});

test('avisa quantos dias ficam sem rotina ao encurtar a vigência', async ({ page }) => {
	const api = await openCalendar(page, PATH, createSeed('2026-12-23'));
	await card(page, 'Rotina A').getByRole('button', { name: 'Edit' }).click();

	const dialog = page.getByRole('alertdialog');
	await expect(dialog.getByLabel('Name')).toHaveCount(0);
	await dialog.getByLabel('End date', { exact: true }).fill('2026-12-20');
	await expect(dialog.getByText('3 days will be left without a routine.')).toBeVisible();
	await dialog.getByRole('button', { name: 'Save' }).click();

	await expect(card(page, 'Rotina A').getByText('12/14 to 12/20')).toBeVisible();
	expect(api.state.routines[0]?.endDate).toBe('2026-12-20');
});

test('não deixa editar uma rotina encerrada', async ({ page }) => {
	const state = createSeed();
	const first = state.routines[0];
	if (first) {
		first.startDate = '2026-11-01';
		first.endDate = '2026-11-30';
	}
	await openCalendar(page, PATH, state);

	await expect(card(page, 'Rotina A').getByText('Ended')).toBeVisible();
	await expect(card(page, 'Rotina A').getByRole('button', { name: 'Edit' })).toHaveCount(0);
});

test('apaga uma rotina agendada depois de confirmar a contagem', async ({ page }) => {
	const api = await openCalendar(page, PATH, createSeed('2026-12-23'));
	await card(page, 'Rotina A').getByRole('button', { name: 'Duplicate' }).click();
	await page.getByRole('alertdialog').getByRole('button', { name: 'Save' }).click();
	await expect(card(page, 'Rotina B')).toBeVisible();

	await card(page, 'Rotina B').getByRole('button', { name: 'Delete' }).click();
	const dialog = page.getByRole('alertdialog');
	await expect(dialog.getByText('Delete Rotina B?')).toBeVisible();
	await expect(
		dialog.getByText("3 items and 0 occurrences will be deleted. This can't be undone."),
	).toBeVisible();
	await dialog.getByRole('button', { name: 'Delete' }).click();

	await expect(card(page, 'Rotina B')).toHaveCount(0);
	expect(api.state.routines).toHaveLength(1);
});

test('não apaga a rotina vigente e leva a editar a vigência', async ({ page }) => {
	const api = await openCalendar(page, PATH, createSeed('2026-12-23'));
	await card(page, 'Rotina A').getByRole('button', { name: 'Delete' }).click();

	const dialog = page.getByRole('alertdialog');
	await expect(dialog.getByText("The routine in effect can't be deleted")).toBeVisible();
	await expect(dialog.getByRole('button', { name: 'Delete' })).toHaveCount(0);
	await dialog.getByRole('button', { name: 'Edit validity' }).click();

	await expect(
		page.getByRole('alertdialog').getByText('Edit the validity of Rotina A'),
	).toBeVisible();
	expect(api.state.routines).toHaveLength(1);
});

test('abre a criação quando chega com new=1 e usa a data da semana', async ({ page }) => {
	await openCalendar(page, '/calendar/routines?date=2026-12-25&new=1');

	const dialog = page.getByRole('alertdialog');
	await expect(dialog.getByText('New routine')).toBeVisible();
	await expect(dialog.getByLabel('Start date')).toHaveValue('2026-12-25');
	await expect(page).toHaveURL(/\/calendar\/routines\?date=2026-12-25$/);
});

test('mostra o estado vazio quando não há rotinas', async ({ page }) => {
	const state = createSeed();
	state.routines = [];
	state.items = [];
	state.occurrences = [];
	await openCalendar(page, PATH, state);

	await expect(page.getByText('No routines yet')).toBeVisible();
});

test('a tela de rotinas não tem violações graves de acessibilidade', async ({ page }) => {
	await openCalendar(page, PATH, createSeed('2026-12-23'));
	await expect(card(page, 'Rotina A')).toBeVisible();

	const results = await new AxeBuilder({ page }).analyze();
	const serious = results.violations.filter(
		(violation) => violation.impact === 'critical' || violation.impact === 'serious',
	);
	expect(serious).toEqual([]);
});
