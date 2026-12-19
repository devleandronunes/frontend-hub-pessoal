import { addRoute, problem } from './router';
import { resolveDay } from './state';

const DAY_IN_MS = 86_400_000;

function toMillis(date: string) {
	const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
	return Date.UTC(year, month - 1, day);
}

addRoute('GET', '/auth/me', () => ({ status: 200, body: { username: 'tester' } }));

addRoute('GET', '/health', () => ({ status: 200, body: 'Healthy' }));

addRoute('GET', '/schedule', ({ state, query }) => {
	const from = query.get('from') ?? '';
	const to = query.get('to') ?? '';
	const span = (toMillis(to) - toMillis(from)) / DAY_IN_MS;

	if (Number.isNaN(span) || span < 0 || span > 30) {
		return problem('PredicateValidator');
	}

	const days = Array.from({ length: span + 1 }, (_, index) => {
		const date = new Date(toMillis(from) + index * DAY_IN_MS).toISOString().slice(0, 10);
		return resolveDay(state, date);
	});

	return { status: 200, body: { days } };
});
