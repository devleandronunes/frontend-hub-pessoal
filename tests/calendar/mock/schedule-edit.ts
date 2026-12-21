import { ensureOccurrence } from './occurrences';
import { addRoute, type MockRequest, type MockResponse, problem } from './router';
import {
	type MockItem,
	type MockOccurrence,
	type MockRoutine,
	type MockState,
	newId,
	resolveDay,
	routineOn,
	weekdayOf,
} from './state';

type Scope = 'OnlyThisDay' | 'FromThisDay' | 'WholeRoutine';

const SCOPES = ['OnlyThisDay', 'FromThisDay', 'WholeRoutine'];

function shiftDate(date: string, amount: number) {
	const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
	return new Date(Date.UTC(year, month - 1, day + amount)).toISOString().slice(0, 10);
}

function nextName(name: string) {
	const match = /^(.*\s)([A-Y])$/.exec(name);
	return match
		? `${match[1]}${String.fromCharCode((match[2] ?? 'A').charCodeAt(0) + 1)}`
		: `${name} 2`;
}

function validate(body: Record<string, unknown>): MockResponse | null {
	const name = String(body.name ?? '').trim();
	const start = String(body.startTime ?? '');
	const end = String(body.endTime ?? '');

	if (!name) {
		return problem('NotEmptyValidator');
	}

	if (!/^\d{2}:\d{2}$/.test(start) || !/^\d{2}:\d{2}$/.test(end) || end <= start) {
		return problem('routine_item_invalid_time_range');
	}

	if (!SCOPES.includes(String(body.scope))) {
		return problem('schedule_invalid_scope');
	}

	return null;
}

function splitRoutine(state: MockState, routine: MockRoutine, date: string, name: string) {
	const fresh: MockRoutine = {
		id: newId(state, 'routine'),
		name: name || nextName(routine.name),
		startDate: date,
		endDate: routine.endDate,
	};
	routine.endDate = shiftDate(date, -1);
	state.routines.push(fresh);

	const mapping = new Map<string, MockItem>();

	for (const item of state.items.filter((candidate) => candidate.routineId === routine.id)) {
		const copy: MockItem = {
			...item,
			id: newId(state, 'item'),
			routineId: fresh.id,
			days: [...item.days],
			activities: item.activities.map((template) => ({ ...template, id: newId(state, 'tpl') })),
		};
		state.items.push(copy);
		mapping.set(item.id, copy);
	}

	for (const occurrence of state.occurrences) {
		const target = occurrence.routineItemId ? mapping.get(occurrence.routineItemId) : undefined;

		if (target && occurrence.date >= date) {
			occurrence.routineItemId = target.id;
		}
	}

	return { routine: fresh, mapping };
}

function applyFields(item: MockItem, body: Record<string, unknown>, state: MockState) {
	item.name = String(body.name).trim();
	item.startTime = String(body.startTime);
	item.endTime = String(body.endTime);

	if (Array.isArray(body.days)) {
		item.days = body.days as MockItem['days'];
	}

	if (body.kind === 'Task' || body.kind === 'Activities') {
		item.kind = body.kind;
	}

	if (item.kind === 'Activities' && Array.isArray(body.activities)) {
		item.activities = (body.activities as string[]).map((title, position) => ({
			id: newId(state, 'tpl'),
			title,
			position,
		}));
	}

	if (item.kind === 'Task') {
		item.activities = [];
	}
}

function currentItem(state: MockState, date: string, routeId: string) {
	const routine = routineOn(state, date);
	const item = state.items.find((candidate) => candidate.id === routeId);
	return routine && item && item.routineId === routine.id ? { routine, item } : null;
}

function sameSet(left: unknown, right: string[]) {
	return Array.isArray(left) && [...left].sort().join() === [...right].sort().join();
}

function create(request: MockRequest): MockResponse {
	const { state, body } = request;
	const date = String(body.date ?? '');
	const scope = body.scope as Scope;
	const invalid = validate(body);

	if (invalid) {
		return invalid;
	}

	const routine = routineOn(state, date);

	if (!routine) {
		return problem('no_active_routine');
	}

	if (scope === 'OnlyThisDay') {
		if (body.days !== undefined && !sameSet(body.days, [weekdayOf(date)])) {
			return problem('days_not_editable_for_one_day');
		}

		const occurrence: MockOccurrence = {
			id: newId(state, 'occ'),
			date,
			routineItemId: null,
			name: String(body.name).trim(),
			startTime: String(body.startTime),
			endTime: String(body.endTime),
			isCancelled: false,
			status: 'Todo',
			taskId: (body.taskId as string | undefined) ?? null,
			kind: body.kind === 'Activities' ? 'Activities' : 'Task',
			activities: ((body.activities as string[] | undefined) ?? []).map((title, position) => ({
				id: newId(state, 'act'),
				title,
				isDone: false,
				position,
				isExtra: true,
			})),
		};
		state.occurrences.push(occurrence);
		return { status: 201, body: resolveDay(state, date) };
	}

	if (!Array.isArray(body.days) || body.days.length === 0) {
		return problem('routine_item_days_required');
	}

	const target =
		scope === 'FromThisDay' && routine.startDate !== date
			? splitRoutine(state, routine, date, String(body.newRoutineName ?? '')).routine
			: routine;
	const item: MockItem = {
		id: newId(state, 'item'),
		routineId: target.id,
		name: '',
		startTime: '',
		endTime: '',
		days: [],
		kind: body.kind === 'Activities' ? 'Activities' : 'Task',
		activities: [],
	};
	applyFields(item, body, state);
	state.items.push(item);

	if (body.taskId) {
		const found = ensureOccurrence(state, date, item.id);
		if (found) {
			found.occurrence.taskId = String(body.taskId);
		}
	}

	return { status: 201, body: resolveDay(state, date) };
}

function update(request: MockRequest): MockResponse {
	const { state, body, params } = request;
	const date = params.date ?? '';
	const routeId = params.itemId ?? '';
	const scope = body.scope as Scope;
	const invalid = validate(body);

	if (invalid) {
		return invalid;
	}

	const oneOff = state.occurrences.find(
		(occurrence) => occurrence.id === routeId && occurrence.routineItemId === null,
	);

	if (oneOff) {
		if (scope !== 'OnlyThisDay') {
			return problem('one_off_requires_only_this_day');
		}

		oneOff.name = String(body.name).trim();
		oneOff.startTime = String(body.startTime);
		oneOff.endTime = String(body.endTime);
		return { status: 200, body: resolveDay(state, date) };
	}

	const current = currentItem(state, date, routeId);

	if (!current) {
		return problem('not_found', 404);
	}

	if (scope === 'OnlyThisDay') {
		if (body.days !== undefined && !sameSet(body.days, current.item.days)) {
			return problem('days_not_editable_for_one_day');
		}

		if (body.kind !== undefined && body.kind !== current.item.kind) {
			return problem('kind_not_editable_for_one_day');
		}

		const currentTitles = current.item.activities.map((template) => template.title);

		if (body.activities !== undefined && !sameSet(body.activities, currentTitles)) {
			return problem('activities_not_editable_for_one_day');
		}

		const found = ensureOccurrence(state, date, routeId);

		if (!found) {
			return problem('not_found', 404);
		}

		found.occurrence.name = String(body.name).trim();
		found.occurrence.startTime = String(body.startTime);
		found.occurrence.endTime = String(body.endTime);
		return { status: 200, body: resolveDay(state, date) };
	}

	if (scope === 'FromThisDay' && current.routine.startDate !== date) {
		const { mapping } = splitRoutine(
			state,
			current.routine,
			date,
			String(body.newRoutineName ?? ''),
		);
		const copy = mapping.get(current.item.id);

		if (!copy) {
			return problem('not_found', 404);
		}

		applyFields(copy, body, state);
		return { status: 200, body: resolveDay(state, date) };
	}

	applyFields(current.item, body, state);
	return { status: 200, body: resolveDay(state, date) };
}

function remove(request: MockRequest): MockResponse {
	const { state, params, query } = request;
	const date = params.date ?? '';
	const routeId = params.itemId ?? '';
	const scope = query.get('scope') as Scope;

	if (!SCOPES.includes(scope)) {
		return problem('schedule_invalid_scope');
	}

	const oneOffIndex = state.occurrences.findIndex(
		(occurrence) => occurrence.id === routeId && occurrence.routineItemId === null,
	);

	if (oneOffIndex >= 0) {
		if (scope !== 'OnlyThisDay') {
			return problem('one_off_requires_only_this_day');
		}

		state.occurrences.splice(oneOffIndex, 1);
		return { status: 204 };
	}

	const current = currentItem(state, date, routeId);

	if (!current) {
		return problem('not_found', 404);
	}

	if (scope === 'OnlyThisDay') {
		const found = ensureOccurrence(state, date, routeId);

		if (found) {
			found.occurrence.isCancelled = true;
		}

		return { status: 204 };
	}

	let target = current.item;

	if (scope === 'FromThisDay' && current.routine.startDate !== date) {
		const { mapping } = splitRoutine(
			state,
			current.routine,
			date,
			String(query.get('newRoutineName') ?? ''),
		);
		target = mapping.get(current.item.id) ?? current.item;
	}

	state.occurrences = state.occurrences.filter(
		(occurrence) => occurrence.routineItemId !== target.id,
	);
	state.items = state.items.filter((item) => item.id !== target.id);
	return { status: 204 };
}

function preview(request: MockRequest): MockResponse {
	const { state, body } = request;
	const date = String(body.date ?? '');
	const scope = body.scope as Scope;
	const action = String(body.action);
	const routine = routineOn(state, date);

	if (!routine) {
		return problem('no_active_routine');
	}

	if (!['Create', 'Update', 'Delete'].includes(action)) {
		return problem('schedule_invalid_action');
	}

	if (action !== 'Delete') {
		const invalid = validate(body);

		if (invalid) {
			return invalid;
		}
	}

	const splits = scope === 'FromThisDay' && routine.startDate !== date;
	const effectiveScope = scope === 'FromThisDay' && !splits ? 'WholeRoutine' : scope;
	const itemIds = new Set(
		state.items.filter((item) => item.routineId === routine.id).map((item) => item.id),
	);
	const base = {
		effectiveScope,
		splitsRoutine: splits,
		routineName: routine.name,
		routineNewEndDate: splits ? shiftDate(date, -1) : null,
		newRoutineName: splits ? String(body.newRoutineName ?? '') || nextName(routine.name) : null,
		newRoutineStartDate: splits ? date : null,
		newRoutineEndDate: splits ? routine.endDate : null,
		occurrencesRepointed: 0,
		occurrencesDeleted: 0,
	};

	if (action === 'Delete') {
		const itemId = String(body.itemId ?? '');
		const count = state.occurrences.filter(
			(occurrence) =>
				occurrence.routineItemId === itemId &&
				(effectiveScope === 'WholeRoutine' || occurrence.date >= date),
		).length;
		return {
			status: 200,
			body: { ...base, occurrencesDeleted: effectiveScope === 'OnlyThisDay' ? 0 : count },
		};
	}

	if (splits) {
		const moved = state.occurrences.filter(
			(occurrence) =>
				occurrence.routineItemId &&
				itemIds.has(occurrence.routineItemId) &&
				occurrence.date >= date,
		).length;
		return { status: 200, body: { ...base, occurrencesRepointed: moved } };
	}

	return { status: 200, body: base };
}

addRoute('POST', '/schedule/items', create);
addRoute('PUT', '/schedule/:date/items/:itemId', update);
addRoute('DELETE', '/schedule/:date/items/:itemId', remove);
addRoute('POST', '/schedule/preview', preview);
