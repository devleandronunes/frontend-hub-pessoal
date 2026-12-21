import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { dayColumn, openCalendar, selectItem, statusGroup } from './helpers';

test('mostra a tarefa da ocorrência com a nota ligada e a ponte para abri-la', async ({ page }) => {
	await openCalendar(page);
	await selectItem(page, '2026-12-18', 'Estudar C#');

	const detail = page.getByRole('region', { name: 'Estudar C#' });
	await expect(detail.getByText('Task for this occurrence')).toBeVisible();
	await expect(detail.getByText('P2 da F2 do M2')).toBeVisible();
	await expect(detail.getByText('Nota com ações')).toBeVisible();
	await expect(detail.getByText('Mon to Fri')).toBeVisible();
	await expect(detail.getByRole('link', { name: 'Open note ›' })).toHaveAttribute(
		'href',
		'/notes/note-actions',
	);
	await expect(statusGroup(page, 'Task')).toBeVisible();
	await expect(statusGroup(page, 'This occurrence')).toBeVisible();
});

test('navega para a nota ao abrir a ponte', async ({ page }) => {
	await openCalendar(page);
	await selectItem(page, '2026-12-18', 'Estudar C#');
	await page.getByRole('link', { name: 'Open note ›' }).click();

	await expect(page).toHaveURL(/\/notes\/note-actions$/, { timeout: 60_000 });
});

test('troca o status da ocorrência sem mexer no da tarefa, e o inverso', async ({ page }) => {
	const api = await openCalendar(page);
	await selectItem(page, '2026-12-18', 'Estudar C#');

	await statusGroup(page, 'This occurrence').getByRole('button', { name: 'Done' }).click();
	await expect(
		dayColumn(page, '2026-12-18').getByRole('button', { name: /^Estudar C#, / }),
	).toHaveAttribute('data-status', 'Done');
	expect(api.state.occurrences.find((item) => item.id === 'occ-5')?.status).toBe('Done');
	expect(api.state.tasks.find((task) => task.id === 'task-p2')?.status).toBe('InProgress');

	await statusGroup(page, 'Task').getByRole('button', { name: 'Done' }).click();
	await expect(statusGroup(page, 'Task').getByRole('button', { name: 'Done' })).toHaveAttribute(
		'aria-pressed',
		'true',
	);
	await statusGroup(page, 'This occurrence').getByRole('button', { name: 'To do' }).click();
	await expect
		.poll(() => api.state.occurrences.find((item) => item.id === 'occ-5')?.status)
		.toBe('Todo');
	expect(api.state.tasks.find((task) => task.id === 'task-p2')?.status).toBe('Done');
	await expect(statusGroup(page, 'Task').getByRole('button', { name: 'Done' })).toHaveAttribute(
		'aria-pressed',
		'true',
	);
});

test('sugere a tarefa anterior e só usa quando o usuário confirma', async ({ page }) => {
	const api = await openCalendar(page, '/calendar?date=2026-12-17');
	await selectItem(page, '2026-12-17', 'Estudar C#');

	await expect(page.getByText('Continue: P2 da F2 do M2')).toBeVisible();
	expect(api.state.occurrences.some((item) => item.date === '2026-12-17' && item.taskId)).toBe(
		false,
	);

	await page.getByRole('button', { name: 'Use', exact: true }).click();
	await expect(page.getByText('Continue: P2 da F2 do M2')).toBeHidden();
	await expect(page.getByText('Task for this occurrence')).toBeVisible();
	await expect
		.poll(
			() =>
				api.state.occurrences.find(
					(item) => item.date === '2026-12-17' && item.routineItemId === 'item-study',
				)?.taskId,
		)
		.toBe('task-p2');
});

test('não sugere quando a tarefa anterior está concluída', async ({ page }) => {
	const api = await openCalendar(page, '/calendar?date=2026-12-17');
	const task = api.state.tasks.find((candidate) => candidate.id === 'task-p2');
	if (task) {
		task.status = 'Done';
	}
	await page.reload();
	await selectItem(page, '2026-12-17', 'Estudar C#');

	await expect(page.getByRole('button', { name: 'Choose a task' })).toBeVisible();
	await expect(page.getByText(/^Continue:/)).toBeHidden();
});

test('troca a tarefa pela lista e cria uma tarefa nova na hora', async ({ page }) => {
	const api = await openCalendar(page, '/calendar?date=2026-12-17');
	await selectItem(page, '2026-12-17', 'Estudar C#');

	await page.getByRole('button', { name: 'Choose a task' }).click();
	await page.getByRole('textbox', { name: 'Search tasks' }).fill('p3');
	await expect(page.getByRole('button', { name: /^P2 da F2/ })).toBeHidden();
	await page.getByRole('button', { name: /^P3 da F2/ }).click();
	await expect(page.getByText('P3 da F2 do M2').first()).toBeVisible();
	await expect(page.getByText('No linked note')).toBeVisible();

	await page.getByRole('button', { name: 'Change ›' }).click();
	await page.getByRole('textbox', { name: 'Task title' }).fill('P4 da F2 do M2');
	await page.getByLabel('Note (optional)').selectOption({ label: 'Estudos de C#' });
	await page.getByRole('button', { name: 'Create and use' }).click();

	const detail = page.getByRole('region', { name: 'Estudar C#' });
	await expect(detail.getByText('P4 da F2 do M2')).toBeVisible();
	await expect(detail.getByText('Estudos de C#')).toBeVisible();
	expect(api.state.tasks.find((task) => task.title === 'P4 da F2 do M2')?.noteId).toBe(
		'note-csharp',
	);

	await page.getByRole('button', { name: 'Change ›' }).click();
	await page.getByRole('button', { name: 'No task' }).click();
	await expect(page.getByRole('button', { name: 'Choose a task' })).toBeVisible();
});

test('vincula uma nota existente a uma tarefa sem nota', async ({ page }) => {
	const api = await openCalendar(page, '/calendar?date=2026-12-17');
	await selectItem(page, '2026-12-17', 'Estudar C#');
	await page.getByRole('button', { name: 'Choose a task' }).click();
	await page.getByRole('button', { name: /^P3 da F2/ }).click();

	await page.getByRole('button', { name: 'Link a note' }).click();
	await page.getByRole('button', { name: 'Estudos de C#' }).click();

	await expect(page.getByRole('link', { name: 'Open note ›' })).toHaveAttribute(
		'href',
		'/notes/note-csharp',
	);
	expect(api.state.tasks.find((task) => task.id === 'task-p3')?.noteId).toBe('note-csharp');
});

test('marca atividades na hora e reverte quando a API falha', async ({ page }) => {
	const api = await openCalendar(page);
	await selectItem(page, '2026-12-18', 'Trabalhar');

	await expect(page.getByText('1 of 3')).toBeVisible();
	await page.getByRole('checkbox', { name: 'Fazer treinamento' }).check();
	await expect(page.getByText('2 of 3')).toBeVisible();
	await expect
		.poll(() => api.state.occurrences.find((item) => item.id === 'occ-6')?.activities[1]?.isDone)
		.toBe(true);

	api.failPattern = /PATCH .*\/activities\//;
	await page.getByRole('checkbox', { name: 'Preencher timesheet' }).check();
	await expect(page.getByText('An unexpected error occurred.')).toBeVisible();
	await expect(page.getByRole('checkbox', { name: 'Preencher timesheet' })).not.toBeChecked();
	await expect(page.getByText('2 of 3')).toBeVisible();
});

test('cria a ocorrência ao marcar uma atividade de um dia sem ocorrência', async ({ page }) => {
	const api = await openCalendar(page, '/calendar?date=2026-12-16');
	await selectItem(page, '2026-12-16', 'Trabalhar');

	await expect(page.getByText('0 of 3')).toBeVisible();
	await page.getByRole('checkbox', { name: 'Ler e-mail' }).check();
	await expect(page.getByText('1 of 3')).toBeVisible();
	await expect
		.poll(
			() =>
				api.state.occurrences
					.find((item) => item.date === '2026-12-16' && item.routineItemId === 'item-work')
					?.activities.filter((activity) => activity.isDone).length,
		)
		.toBe(1);
	await expect(page.getByRole('checkbox', { name: 'Ler e-mail' })).toBeChecked();
});

test('adiciona e remove atividade extra, e protege as do modelo', async ({ page }) => {
	await openCalendar(page);
	await selectItem(page, '2026-12-18', 'Trabalhar');

	await expect(page.getByRole('button', { name: /^Remove / })).toHaveCount(0);

	await page.getByRole('textbox', { name: 'Activity title' }).fill('Responder chamados');
	await page.getByRole('button', { name: 'Add activity' }).click();
	await expect(page.getByRole('checkbox', { name: 'Responder chamados' })).toBeVisible();
	await expect(page.getByText('1 of 4')).toBeVisible();

	await page.getByRole('button', { name: 'Remove Responder chamados' }).click();
	await expect(page.getByRole('checkbox', { name: 'Responder chamados' })).toBeHidden();
	await expect(page.getByText('1 of 3')).toBeVisible();
});

test('adiciona, marca e remove atividade do dia em item de tarefa, só naquele dia', async ({
	page,
}) => {
	await openCalendar(page);
	await selectItem(page, '2026-12-18', 'Estudar C#');

	await expect(page.getByRole('heading', { name: 'Day activities' })).toBeVisible();
	await page.getByRole('textbox', { name: 'Activity title' }).fill('Ligar para o banco');
	await page.getByRole('button', { name: 'Add activity' }).click();

	const checkbox = page.getByRole('checkbox', { name: /Ligar para o banco/ });
	await expect(checkbox).toBeVisible();
	await expect(page.getByText('Only today')).toBeVisible();
	await checkbox.check();
	await expect(page.getByText('1 of 1')).toBeVisible();
	await expect(dayColumn(page, '2026-12-18').getByText('1 activity')).toBeVisible();
	await expect(dayColumn(page, '2026-12-17').getByText('1 activity')).toBeHidden();

	await page.getByRole('button', { name: 'Remove Ligar para o banco' }).click();
	await expect(checkbox).toBeHidden();
});

test('o painel com o detalhe não tem violações graves de acessibilidade', async ({ page }) => {
	await openCalendar(page);
	await selectItem(page, '2026-12-18', 'Estudar C#');
	await expect(page.getByText('Task for this occurrence')).toBeVisible();

	const results = await new AxeBuilder({ page }).analyze();
	const serious = results.violations.filter(
		(violation) => violation.impact === 'critical' || violation.impact === 'serious',
	);
	expect(serious).toEqual([]);
});
