import { addRoute, type MockResponse, problem } from './router';
import { type MockItem, type MockRoutine, type MockState, newId } from './state';

const STAMP = '2026-12-10T12:00:00Z';

function occurrenceCountOf(state: MockState, routineId: string) {
	const itemIds = new Set(
		state.items.filter((item) => item.routineId === routineId).map((item) => item.id),
	);

	return state.occurrences.filter(
		(occurrence) => occurrence.routineItemId && itemIds.has(occurrence.routineItemId),
	).length;
}

export function routineDetail(state: MockState, id: string) {
	const routine = state.routines.find((candidate) => candidate.id === id);

	if (!routine) {
		return null;
	}

	return {
		...routine,
		occurrenceCount: occurrenceCountOf(state, id),
		createdAt: STAMP,
		updatedAt: STAMP,
		items: state.items
			.filter((item) => item.routineId === id)
			.map((item: MockItem) => ({
				id: item.id,
				routineId: item.routineId,
				name: item.name,
				startTime: item.startTime,
				endTime: item.endTime,
				days: item.days,
				kind: item.kind,
				activities: item.activities,
			})),
	};
}

function summary(state: MockState, routine: MockRoutine) {
	return {
		...routine,
		createdAt: STAMP,
		updatedAt: STAMP,
		itemCount: state.items.filter((item) => item.routineId === routine.id).length,
		occurrenceCount: occurrenceCountOf(state, routine.id),
	};
}

function validate(
	state: MockState,
	body: Record<string, unknown>,
	ignoreId: string | null,
): { error: MockResponse } | { name: string; startDate: string; endDate: string | null } {
	const name = String(body.name ?? '').trim();
	const startDate = String(body.startDate ?? '');
	const endDate = (body.endDate as string | null | undefined) ?? null;

	if (!name) {
		return { error: problem('NotEmptyValidator') };
	}

	if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
		return { error: problem('routine_start_date_required') };
	}

	if (endDate !== null && endDate < startDate) {
		return { error: problem('routine_invalid_period') };
	}

	const overlaps = state.routines.some(
		(routine) =>
			routine.id !== ignoreId &&
			routine.startDate <= (endDate ?? '9999-12-31') &&
			(routine.endDate ?? '9999-12-31') >= startDate,
	);

	return overlaps ? { error: problem('routine_overlap') } : { name, startDate, endDate };
}

addRoute('GET', '/routines', ({ state }) => ({
	status: 200,
	body: [...state.routines]
		.sort((a, b) => b.startDate.localeCompare(a.startDate))
		.map((routine) => summary(state, routine)),
}));

addRoute('GET', '/routines/:id', ({ state, params }) => {
	const detail = routineDetail(state, params.id ?? '');
	return detail ? { status: 200, body: detail } : problem('not_found', 404);
});

addRoute('POST', '/routines', ({ state, body }) => {
	const input = validate(state, body, null);

	if ('error' in input) {
		return input.error;
	}

	const routine: MockRoutine = { id: newId(state, 'routine'), ...input };
	state.routines.push(routine);
	return { status: 201, body: summary(state, routine) };
});

addRoute('PUT', '/routines/:id', ({ state, params, body }) => {
	const routine = state.routines.find((candidate) => candidate.id === params.id);

	if (!routine) {
		return problem('not_found', 404);
	}

	const input = validate(state, body, routine.id);

	if ('error' in input) {
		return input.error;
	}

	Object.assign(routine, input);
	return { status: 200, body: summary(state, routine) };
});

addRoute('POST', '/routines/:id/duplicate', ({ state, params, body }) => {
	const source = state.routines.find((candidate) => candidate.id === params.id);

	if (!source) {
		return problem('not_found', 404);
	}

	const input = validate(state, body, null);

	if ('error' in input) {
		return input.error;
	}

	const routine: MockRoutine = { id: newId(state, 'routine'), ...input };
	state.routines.push(routine);

	for (const item of state.items.filter((candidate) => candidate.routineId === source.id)) {
		state.items.push({
			...item,
			id: newId(state, 'item'),
			routineId: routine.id,
			days: [...item.days],
			activities: item.activities.map((template) => ({ ...template, id: newId(state, 'tpl') })),
		});
	}

	return { status: 201, body: routineDetail(state, routine.id) };
});

addRoute('DELETE', '/routines/:id', ({ state, params }) => {
	const routine = state.routines.find((candidate) => candidate.id === params.id);

	if (!routine) {
		return problem('not_found', 404);
	}

	const itemIds = new Set(
		state.items.filter((item) => item.routineId === routine.id).map((item) => item.id),
	);
	state.occurrences = state.occurrences.filter(
		(occurrence) => !occurrence.routineItemId || !itemIds.has(occurrence.routineItemId),
	);
	state.items = state.items.filter((item) => item.routineId !== routine.id);
	state.routines = state.routines.filter((candidate) => candidate.id !== routine.id);
	return { status: 204 };
});
