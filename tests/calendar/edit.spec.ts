import { expect, test } from '@playwright/test';
import { dayColumn, openCalendar, selectItem, statusGroup } from './helpers';

test('edita "Deste dia em diante": mostra a prévia, cria a Rotina B e preserva o passado', async ({
	page,
}) => {
	const api = await openCalendar(page);
	await selectItem(page, '2026-12-18', 'Estudar C#');
	await page.getByRole('button', { name: 'Edit' }).click();

	await expect(page.getByRole('heading', { name: 'Edit item' })).toBeVisible();
	await expect(page.getByRole('radio', { name: 'From this day on' })).toBeChecked();
	await expect(
		page.getByText('Creates Rotina B from 12/18. Rotina A stays in effect until 12/17.'),
	).toBeVisible();

	await page.getByLabel('Start').fill('08:00');
	await expect(
		page.getByRole('status').filter({ hasText: 'Creates Rotina B, moves 2 occurrences' }),
	).toBeVisible();
	await page.getByRole('button', { name: 'Save' }).click();

	await expect(page.getByRole('heading', { name: 'Estudar C#', level: 3 })).toBeVisible();
	await expect(page.getByText('Rotina B · in effect')).toBeVisible();
	await expect(
		dayColumn(page, '2026-12-18').getByRole('button', { name: 'Estudar C#, 08:00 to 10:00' }),
	).toBeVisible();
	await expect(
		dayColumn(page, '2026-12-17').getByRole('button', { name: 'Estudar C#, 09:00 to 10:00' }),
	).toBeVisible();
	await expect(page.getByText('P2 da F2 do M2').first()).toBeVisible();
	await expect(
		statusGroup(page, 'This occurrence').getByRole('button', { name: 'In progress' }),
	).toHaveAttribute('aria-pressed', 'true');

	expect(
		api.state.routines.map((routine) => [routine.name, routine.startDate, routine.endDate]),
	).toEqual([
		['Rotina A', '2026-12-14', '2026-12-17'],
		['Rotina B', '2026-12-18', null],
	]);
});

test('edita "Só este dia": altera apenas o dia e bloqueia dias e conteúdo', async ({ page }) => {
	const api = await openCalendar(page);
	await selectItem(page, '2026-12-18', 'Trabalhar');
	await page.getByRole('button', { name: 'Edit' }).click();

	await page.getByRole('radio', { name: 'Only this day' }).check();
	await expect(page.getByRole('button', { name: 'Friday' })).toBeDisabled();
	await expect(page.getByText("Days and content can't be changed for a single day.")).toBeVisible();
	await page.getByLabel('Name').fill('Trabalhar remoto');
	await page.getByRole('button', { name: 'Save' }).click();

	await expect(
		dayColumn(page, '2026-12-18').getByRole('button', { name: 'Trabalhar remoto, 10:30 to 17:00' }),
	).toBeVisible();
	await expect(
		dayColumn(page, '2026-12-17').getByRole('button', { name: 'Trabalhar, 11:00 to 17:00' }),
	).toBeVisible();
	await expect(page.getByText('Rotina A · in effect')).toBeVisible();
	await expect(page.getByText('Only today')).toBeVisible();
	expect(api.state.routines).toHaveLength(1);
});

test('bloqueia o envio e mostra os erros nos campos', async ({ page }) => {
	const api = await openCalendar(page);
	await selectItem(page, '2026-12-18', 'Estudar C#');
	await page.getByRole('button', { name: 'Edit' }).click();
	await page.getByRole('radio', { name: 'The whole routine' }).check();

	await page.getByLabel('Name').fill('');
	await page.getByLabel('End').fill('08:00');
	await page.getByRole('button', { name: 'Friday' }).click();
	for (const day of ['Monday', 'Tuesday', 'Wednesday', 'Thursday']) {
		await page.getByRole('button', { name: day }).click();
	}
	await page.getByRole('button', { name: 'Save' }).click();

	await expect(page.getByText('Enter a name')).toBeVisible();
	await expect(page.getByText('After the start')).toBeVisible();
	await expect(page.getByText('Pick at least one day')).toBeVisible();
	expect(api.requests.some((request) => request.method === 'PUT')).toBe(false);
});

test('cria um item de atividades em toda a rotina, com bloco-fantasma na grade', async ({
	page,
}) => {
	const api = await openCalendar(page);
	await page.getByRole('button', { name: 'New item' }).click();

	await expect(page.getByRole('heading', { name: 'New item' })).toBeVisible();
	await expect(page.getByRole('radio', { name: 'The whole routine' })).toBeChecked();

	await page.getByLabel('Name').fill('Guitarra');
	await page.getByLabel('Start').fill('19:00');
	await page.getByLabel('End').fill('19:45');
	await expect(dayColumn(page, '2026-12-18').getByTestId('ghost-block')).toContainText(
		'19:00 – 19:45',
	);

	await page.getByRole('button', { name: 'Friday' }).click();
	await page.getByRole('button', { name: 'Monday' }).click();
	await page.getByRole('button', { name: 'Wednesday' }).click();
	await page.getByRole('button', { name: 'Activities' }).click();
	await page.getByRole('button', { name: 'Add activity' }).click();
	await page.getByLabel('Activity 1', { exact: true }).fill('Escalas');
	await page.getByRole('button', { name: 'Add activity' }).click();
	await page.getByLabel('Activity 2', { exact: true }).fill('Música nova');
	await page.getByRole('button', { name: 'Save' }).click();

	await expect(page.getByTestId('ghost-block')).toHaveCount(0);
	await expect(
		dayColumn(page, '2026-12-14').getByRole('button', { name: 'Guitarra, 19:00 to 19:45' }),
	).toBeVisible();
	await expect(
		dayColumn(page, '2026-12-16').getByRole('button', { name: 'Guitarra, 19:00 to 19:45' }),
	).toBeVisible();
	await expect(
		dayColumn(page, '2026-12-15').getByRole('button', { name: /^Guitarra/ }),
	).toHaveCount(0);
	await expect(
		dayColumn(page, '2026-12-18').getByRole('button', { name: /^Guitarra/ }),
	).toHaveCount(0);

	const created = api.state.items.find((item) => item.name === 'Guitarra');
	expect(created?.days).toEqual(['Monday', 'Wednesday']);
	expect(created?.activities.map((activity) => activity.title)).toEqual(['Escalas', 'Música nova']);
});

test('cria um item avulso em "Só este dia"', async ({ page }) => {
	const api = await openCalendar(page, '/calendar?date=2026-12-20');
	await expect(page.getByText('Free day')).toBeVisible();
	await page.getByRole('button', { name: 'Add item' }).click();

	await page.getByLabel('Name').fill('Almoço em família');
	await page.getByLabel('Start').fill('12:00');
	await page.getByLabel('End').fill('14:00');
	await page.getByRole('radio', { name: 'Only this day' }).check();
	await page.getByRole('button', { name: 'Save' }).click();

	await expect(
		dayColumn(page, '2026-12-20').getByRole('button', {
			name: 'Almoço em família, 12:00 to 14:00',
		}),
	).toBeVisible();
	await expect(page.getByText('Only today')).toBeVisible();
	expect(api.state.occurrences.some((occurrence) => occurrence.routineItemId === null)).toBe(true);
});

test('mostra o erro do servidor no painel e permite tentar de novo', async ({ page }) => {
	const api = await openCalendar(page);
	await page.getByRole('button', { name: 'New item' }).click();
	await page.getByLabel('Name').fill('Guitarra');

	api.failPattern = /POST \/schedule\/items/;
	api.failStatus = 400;
	api.failCode = 'no_active_routine';
	await page.getByRole('button', { name: 'Save' }).click();

	await expect(page.getByText('There is no routine in effect on this day.')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Save' })).toBeEnabled();

	api.failPattern = null;
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('heading', { name: 'Guitarra', level: 3 })).toBeVisible();
});

test('oferece criar a rotina quando não há rotina vigente', async ({ page }) => {
	await openCalendar(page, '/calendar?date=2026-12-11');
	await page.getByRole('button', { name: 'New item' }).click();

	await expect(page.getByRole('heading', { name: 'No routine in effect' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Create a routine' })).toHaveAttribute(
		'href',
		'/calendar/routines?date=2026-12-11&new=1',
	);
});

test('remove o item de toda a rotina mostrando quantas ocorrências serão apagadas', async ({
	page,
}) => {
	const api = await openCalendar(page);
	await selectItem(page, '2026-12-18', 'Trabalhar');
	await page.getByRole('button', { name: 'Remove' }).click();

	const dialog = page.getByRole('alertdialog');
	await dialog.getByRole('radio', { name: 'The whole routine' }).check();
	await expect(dialog.getByText('2 occurrences will be deleted.')).toBeVisible();
	await dialog.getByRole('button', { name: 'Remove' }).click();

	await expect(
		dayColumn(page, '2026-12-18').getByRole('button', { name: /^Trabalhar/ }),
	).toHaveCount(0);
	await expect(
		dayColumn(page, '2026-12-16').getByRole('button', { name: /^Trabalhar/ }),
	).toHaveCount(0);
	expect(api.state.items.some((item) => item.id === 'item-work')).toBe(false);
});

test('remove só neste dia e preserva os outros', async ({ page }) => {
	await openCalendar(page);
	await selectItem(page, '2026-12-18', 'Trabalhar');
	await page.getByRole('button', { name: 'Remove' }).click();

	const dialog = page.getByRole('alertdialog');
	await dialog.getByRole('radio', { name: 'Only this day' }).check();
	await expect(dialog.getByText('Hides the item on 12/18 only.')).toBeVisible();
	await dialog.getByRole('button', { name: 'Remove' }).click();

	await expect(
		dayColumn(page, '2026-12-18').getByRole('button', { name: /^Trabalhar/ }),
	).toHaveCount(0);
	await expect(
		dayColumn(page, '2026-12-17').getByRole('button', { name: /^Trabalhar/ }),
	).toHaveCount(1);
});

test('bloqueia "Só este dia" ao mudar o conteúdo para atividades', async ({ page }) => {
	await openCalendar(page);
	await selectItem(page, '2026-12-18', 'Estudar C#');
	await page.getByRole('button', { name: 'Edit' }).click();

	await page.getByRole('button', { name: 'Activities' }).click();
	await page.getByRole('button', { name: 'Add activity' }).click();
	await page.getByRole('textbox', { name: 'Activity 1' }).fill('Ler e-mail');

	await expect(page.getByRole('radio', { name: /Only this day/ })).toBeDisabled();
	await expect(page.getByRole('radio', { name: /From this day on/ })).toBeChecked();
	await expect(
		page.getByText(
			/Days, content and template activities change from this day on or in the whole routine/,
		),
	).toBeVisible();
});
