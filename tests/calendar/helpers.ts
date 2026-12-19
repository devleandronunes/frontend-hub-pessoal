import type { Page } from '@playwright/test';
import { installMockApi } from './mock/install';
import type { MockState } from './mock/state';

export const TODAY = '2026-12-18T10:30:00-03:00';

export async function openCalendar(page: Page, path = '/calendar', state?: MockState) {
	const api = await installMockApi(page, state);
	await page.clock.setFixedTime(new Date(TODAY));
	await page.goto(path);
	return api;
}

export function dayColumn(page: Page, date: string) {
	return page.getByTestId(`day-column-${date}`);
}

export async function selectItem(page: Page, date: string, name: string) {
	await dayColumn(page, date)
		.getByRole('button', { name: new RegExp(`^${name}, `) })
		.click();
}

export function statusGroup(page: Page, label: string) {
	return page.getByRole('group', { name: label });
}
