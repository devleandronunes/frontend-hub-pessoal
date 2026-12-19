import type { Page } from '@playwright/test';
import { dispatch } from './router';
import './occurrences';
import './routines';
import './schedule';
import './schedule-edit';
import './tasks';
import { createSeed, type MockState } from './state';

const API_PATTERN = /^http:\/\/localhost:8080\//;

const CORS_HEADERS = {
	'access-control-allow-origin': '*',
	'access-control-allow-headers': '*',
	'access-control-allow-methods': '*',
};

export type MockApi = {
	state: MockState;
	offline: boolean;
	delayMs: number;
	failPattern: RegExp | null;
	failStatus: number;
	failCode: string;
	requests: { method: string; path: string; body: Record<string, unknown> }[];
};

export async function installMockApi(page: Page, state: MockState = createSeed()) {
	const api: MockApi = {
		state,
		offline: false,
		delayMs: 0,
		failPattern: null,
		failStatus: 500,
		failCode: 'internal_error',
		requests: [],
	};

	await page.addInitScript(() => {
		window.localStorage.setItem('hub-pessoal:token', 'test-token');
	});

	await page.route(API_PATTERN, async (route) => {
		const request = route.request();

		if (request.method() === 'OPTIONS') {
			await route.fulfill({ status: 204, headers: CORS_HEADERS });
			return;
		}

		const url = new URL(request.url());
		const isShell = url.pathname === '/auth/me' || url.pathname === '/health';

		if (api.offline && !isShell) {
			await route.abort('failed');
			return;
		}

		if (api.delayMs > 0) {
			await new Promise((resolve) => setTimeout(resolve, api.delayMs));
		}

		const body = request.postData() ? JSON.parse(request.postData() ?? '{}') : {};
		api.requests.push({ method: request.method(), path: url.pathname + url.search, body });

		if (api.failPattern?.test(`${request.method()} ${url.pathname}`)) {
			await route.fulfill({
				status: api.failStatus,
				headers: CORS_HEADERS,
				contentType: 'application/json',
				body: JSON.stringify({ code: api.failCode }),
			});
			return;
		}

		const response = dispatch(api.state, request.method(), url, body);
		const isText = typeof response.body === 'string';

		await route.fulfill({
			status: response.status,
			headers: CORS_HEADERS,
			contentType: isText ? 'text/plain' : 'application/json',
			body:
				response.body === undefined
					? ''
					: isText
						? String(response.body)
						: JSON.stringify(response.body),
		});
	});

	return api;
}
