import { expect, test } from '@playwright/test';
import { login, uniqueTitle } from './helpers';

//========================================
// SYNC ROUND TRIP
//========================================
// Creates a note, confirms the sync plan
// and finds the commit in the sync history.
// Uses the real dev notes repository.
//========================================

test('creates a note, syncs it, and finds it in the sync history', async ({ page }) => {
	await login(page);

	const title = uniqueTitle('Nota sincronizada E2E');

	await page.getByRole('button', { name: 'New note' }).click();
	await page.getByLabel('Name').fill(title);
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/notes\/[\w-]+/);

	await page.getByRole('button', { name: /Local changes|Sync|Remote changes|Diverged/ }).click();

	await expect(page.getByText('Loading the sync plan...')).toBeHidden({ timeout: 10000 });
	// O diálogo fecha no clique: o histórico só tem o commit depois da resposta do apply.
	const applied = page.waitForResponse('**/sync/apply', { timeout: 15000 });
	await page.getByRole('button', { name: 'Continue' }).click();
	await applied;

	await expect(page.getByRole('button', { name: /Synced|Sync/ })).toBeVisible({ timeout: 15000 });

	await page.goto('/notes/history');
	await expect(page.getByText('Sync history')).toBeVisible();
	// Com várias mudanças pendentes o título não vai na mensagem do commit: a nota é procurada na
	// lista de arquivos do commit mais recente.
	const latest = page.getByRole('listitem').first();
	await latest.getByRole('button').click();
	await expect(latest.getByText(`${title}.md`)).toBeVisible();
});

//========================================
// SYNC REQUEST FAILURE
//========================================
// Cuts the apply request and expects the
// dialog to close with an error message,
// instead of staying on "Syncing...".
// The apply request never reaches the
// server, so nothing is pushed.
//========================================

test('closes the sync dialog with an error when the apply request fails', async ({ page }) => {
	test.setTimeout(120000);
	await login(page);

	await page.getByRole('button', { name: 'New note' }).click();
	await page.getByLabel('Name').fill(uniqueTitle('Nota sync falha'));
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/notes\/[\w-]+/);

	await page.route('**/sync/apply', (route) => route.abort());
	await page.getByRole('button', { name: /Local changes|Sync|Remote changes|Diverged/ }).click();
	await expect(page.getByText('Loading the sync plan...')).toBeHidden({ timeout: 90000 });
	await page.getByRole('button', { name: 'Continue' }).click();

	await expect(
		page.getByText("Couldn't reach the server. Check your connection and try again."),
	).toBeVisible();
	await expect(page.getByRole('alertdialog')).toBeHidden();
});
