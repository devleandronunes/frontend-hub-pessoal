import { addRoute, type MockRequest, type MockResponse, problem } from './router';
import {
	type MockItem,
	type MockOccurrence,
	type MockState,
	newId,
	resolveItem,
	resolveOneOff,
	routineOn,
} from './state';

const STATUSES = ['Todo', 'InProgress', 'Done'];

export function ensureOccurrence(state: MockState, date: string, routeId: string) {
	const oneOff = state.occurrences.find(
		(occurrence) => occurrence.id === routeId && occurrence.routineItemId === null,
	);

	if (oneOff) {
		return { occurrence: oneOff, item: null };
	}

	const routine = routineOn(state, date);
	const item = state.items.find((candidate) => candidate.id === routeId);

	if (!routine || !item || item.routineId !== routine.id) {
		return null;
	}

	let occurrence = state.occurrences.find(
		(candidate) => candidate.routineItemId === item.id && candidate.date === date,
	);

	if (!occurrence) {
		occurrence = {
			id: newId(state, 'occ'),
			date,
			routineItemId: item.id,
			name: null,
			startTime: null,
			endTime: null,
			isCancelled: false,
			status: 'Todo',
			taskId: null,
			kind: item.kind,
			activities: item.activities.map((template) => ({
				id: newId(state, 'act'),
				title: template.title,
				isDone: false,
				position: template.position,
				isExtra: false,
			})),
		};
		state.occurrences.push(occurrence);
	}

	return { occurrence, item };
}

function resolved(
	state: MockState,
	date: string,
	found: { occurrence: MockOccurrence; item: MockItem | null },
) {
	return found.item
		? resolveItem(state, found.item, date, found.occurrence)
		: resolveOneOff(state, found.occurrence);
}

function withItem(
	request: MockRequest,
	action: (found: { occurrence: MockOccurrence; item: MockItem | null }) => MockResponse,
) {
	const found = ensureOccurrence(
		request.state,
		request.params.date ?? '',
		request.params.itemId ?? '',
	);
	return found ? action(found) : problem('not_found', 404);
}

addRoute('PATCH', '/schedule/:date/items/:itemId/status', (request) =>
	withItem(request, (found) => {
		const status = String(request.body.status ?? '');

		if (!STATUSES.includes(status)) {
			return problem('PredicateValidator');
		}

		found.occurrence.status = status as MockOccurrence['status'];
		return { status: 200, body: resolved(request.state, request.params.date ?? '', found) };
	}),
);

addRoute('PUT', '/schedule/:date/items/:itemId/task', (request) =>
	withItem(request, (found) => {
		const taskId = (request.body.taskId as string | null | undefined) ?? null;

		if (taskId && !request.state.tasks.some((task) => task.id === taskId)) {
			return problem('occurrence_task_not_found');
		}

		found.occurrence.taskId = taskId;
		return { status: 200, body: resolved(request.state, request.params.date ?? '', found) };
	}),
);

addRoute('PATCH', '/schedule/:date/items/:itemId/activities/:activityId', (request) =>
	withItem(request, (found) => {
		const activityId = request.params.activityId ?? '';
		const templateIndex =
			found.item?.activities.findIndex((template) => template.id === activityId) ?? -1;
		const activity =
			found.occurrence.activities.find((candidate) => candidate.id === activityId) ??
			found.occurrence.activities[templateIndex];

		if (!activity) {
			return problem('not_found', 404);
		}

		activity.isDone = Boolean(request.body.isDone);
		return { status: 200, body: resolved(request.state, request.params.date ?? '', found) };
	}),
);

addRoute('POST', '/schedule/:date/items/:itemId/activities', (request) =>
	withItem(request, (found) => {
		const title = String(request.body.title ?? '').trim();

		if (!title) {
			return problem('NotEmptyValidator');
		}

		found.occurrence.activities.push({
			id: newId(request.state, 'act'),
			title,
			isDone: false,
			position: found.occurrence.activities.length,
			isExtra: true,
		});
		return { status: 201, body: resolved(request.state, request.params.date ?? '', found) };
	}),
);

addRoute('DELETE', '/occurrences/:id/activities/:activityId', ({ state, params }) => {
	const occurrence = state.occurrences.find((candidate) => candidate.id === params.id);
	const index =
		occurrence?.activities.findIndex((activity) => activity.id === params.activityId) ?? -1;

	if (!occurrence || index < 0) {
		return problem('not_found', 404);
	}

	occurrence.activities.splice(index, 1);
	return { status: 204 };
});
