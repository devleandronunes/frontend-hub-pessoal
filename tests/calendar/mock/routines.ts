import { addRoute, problem } from './router';
import type { MockItem, MockState } from './state';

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

addRoute('GET', '/routines/:id', ({ state, params }) => {
	const detail = routineDetail(state, params.id ?? '');
	return detail ? { status: 200, body: detail } : problem('not_found', 404);
});
