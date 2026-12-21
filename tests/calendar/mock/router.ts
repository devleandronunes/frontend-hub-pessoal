import type { MockState } from './state';

export type MockRequest = {
	state: MockState;
	method: string;
	path: string;
	params: Record<string, string>;
	query: URLSearchParams;
	body: Record<string, unknown>;
};

export type MockResponse = { status: number; body?: unknown };

export type MockHandler = (request: MockRequest) => MockResponse;

type Entry = { method: string; pattern: RegExp; handler: MockHandler };

const entries: Entry[] = [];

export function addRoute(method: string, path: string, handler: MockHandler) {
	const pattern = new RegExp(`^${path.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`);
	entries.push({ method, pattern, handler });
}

export function dispatch(
	state: MockState,
	method: string,
	url: URL,
	body: Record<string, unknown>,
): MockResponse {
	for (const entry of entries) {
		const match = entry.pattern.exec(url.pathname);

		if (entry.method === method && match) {
			return entry.handler({
				state,
				method,
				path: url.pathname,
				params: { ...match.groups },
				query: url.searchParams,
				body,
			});
		}
	}

	return { status: 404, body: { code: 'not_found' } };
}

export function problem(code: string, status = 400): MockResponse {
	return { status, body: { code } };
}
