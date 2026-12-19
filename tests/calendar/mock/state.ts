import type { ItemKind, WeekdayName, WorkStatus } from '@/services/schedule-service';

export type MockRoutine = {
	id: string;
	name: string;
	startDate: string;
	endDate: string | null;
};

export type MockTemplate = { id: string; title: string; position: number };

export type MockItem = {
	id: string;
	routineId: string;
	name: string;
	startTime: string;
	endTime: string;
	days: WeekdayName[];
	kind: ItemKind;
	activities: MockTemplate[];
};

export type MockActivity = {
	id: string;
	title: string;
	isDone: boolean;
	position: number;
	isExtra: boolean;
};

export type MockOccurrence = {
	id: string;
	date: string;
	routineItemId: string | null;
	name: string | null;
	startTime: string | null;
	endTime: string | null;
	isCancelled: boolean;
	status: WorkStatus;
	taskId: string | null;
	kind: ItemKind;
	activities: MockActivity[];
};

export type MockTask = {
	id: string;
	title: string;
	description: string;
	status: WorkStatus;
	noteId: string | null;
	createdAt: string;
	updatedAt: string;
};

export type MockNote = { id: string; title: string };

export type MockState = {
	routines: MockRoutine[];
	items: MockItem[];
	occurrences: MockOccurrence[];
	tasks: MockTask[];
	notes: MockNote[];
	sequence: number;
};

const WEEKDAYS: WeekdayName[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const STAMP = '2026-12-10T12:00:00Z';

export function newId(state: MockState, prefix: string) {
	state.sequence += 1;
	return `${prefix}-${state.sequence}`;
}

export function createSeed(routineEndDate: string | null = null): MockState {
	const tasks: MockTask[] = [
		{
			id: 'task-p1',
			title: 'P1 da F2 do M2',
			description: '',
			status: 'Done',
			noteId: 'note-actions',
			createdAt: STAMP,
			updatedAt: STAMP,
		},
		{
			id: 'task-p2',
			title: 'P2 da F2 do M2',
			description: '',
			status: 'InProgress',
			noteId: 'note-actions',
			createdAt: STAMP,
			updatedAt: STAMP,
		},
		{
			id: 'task-p3',
			title: 'P3 da F2 do M2',
			description: '',
			status: 'Todo',
			noteId: null,
			createdAt: STAMP,
			updatedAt: STAMP,
		},
	];

	const occurrence = (
		id: string,
		date: string,
		itemId: string,
		kind: ItemKind,
		status: WorkStatus,
		taskId: string | null,
		overrides: Partial<MockOccurrence> = {},
	): MockOccurrence => ({
		id,
		date,
		routineItemId: itemId,
		name: null,
		startTime: null,
		endTime: null,
		isCancelled: false,
		status,
		taskId,
		kind,
		activities: [],
		...overrides,
	});

	return {
		routines: [
			{ id: 'routine-a', name: 'Rotina A', startDate: '2026-12-14', endDate: routineEndDate },
		],
		items: [
			{
				id: 'item-study',
				routineId: 'routine-a',
				name: 'Estudar C#',
				startTime: '09:00',
				endTime: '10:00',
				days: WEEKDAYS,
				kind: 'Task',
				activities: [],
			},
			{
				id: 'item-work',
				routineId: 'routine-a',
				name: 'Trabalhar',
				startTime: '10:30',
				endTime: '17:00',
				days: WEEKDAYS,
				kind: 'Activities',
				activities: [
					{ id: 'tpl-mail', title: 'Ler e-mail', position: 0 },
					{ id: 'tpl-training', title: 'Fazer treinamento', position: 1 },
					{ id: 'tpl-timesheet', title: 'Preencher timesheet', position: 2 },
				],
			},
			{
				id: 'item-college',
				routineId: 'routine-a',
				name: 'Faculdade',
				startTime: '14:00',
				endTime: '16:00',
				days: ['Saturday'],
				kind: 'Task',
				activities: [],
			},
		],
		occurrences: [
			occurrence('occ-1', '2026-12-14', 'item-study', 'Task', 'Done', 'task-p1'),
			occurrence('occ-2', '2026-12-15', 'item-study', 'Task', 'Done', 'task-p2'),
			occurrence('occ-3', '2026-12-16', 'item-study', 'Task', 'Done', 'task-p2'),
			occurrence('occ-4', '2026-12-17', 'item-work', 'Activities', 'Todo', null, {
				startTime: '11:00',
				activities: [
					{ id: 'act-4', title: 'Ler e-mail', isDone: false, position: 0, isExtra: false },
					{ id: 'act-5', title: 'Fazer treinamento', isDone: false, position: 1, isExtra: false },
					{ id: 'act-6', title: 'Preencher timesheet', isDone: false, position: 2, isExtra: false },
				],
			}),
			occurrence('occ-5', '2026-12-18', 'item-study', 'Task', 'InProgress', 'task-p2'),
			occurrence('occ-6', '2026-12-18', 'item-work', 'Activities', 'InProgress', null, {
				activities: [
					{ id: 'act-1', title: 'Ler e-mail', isDone: true, position: 0, isExtra: false },
					{ id: 'act-2', title: 'Fazer treinamento', isDone: false, position: 1, isExtra: false },
					{ id: 'act-3', title: 'Preencher timesheet', isDone: false, position: 2, isExtra: false },
				],
			}),
		],
		tasks,
		notes: [
			{ id: 'note-actions', title: 'Nota com ações' },
			{ id: 'note-csharp', title: 'Estudos de C#' },
		],
		sequence: 100,
	};
}

export function routineOn(state: MockState, date: string): MockRoutine | null {
	return (
		state.routines.find(
			(routine) =>
				routine.startDate <= date && (routine.endDate === null || routine.endDate >= date),
		) ?? null
	);
}

export function taskSummary(state: MockState, taskId: string | null) {
	const task = state.tasks.find((candidate) => candidate.id === taskId);
	return task ?? null;
}

function suggestionFor(state: MockState, item: MockItem, date: string) {
	if (item.kind !== 'Task') {
		return null;
	}

	const previous = state.occurrences
		.filter(
			(occurrence) =>
				occurrence.routineItemId === item.id && occurrence.date < date && occurrence.taskId,
		)
		.sort((a, b) => b.date.localeCompare(a.date))[0];
	const task = state.tasks.find((candidate) => candidate.id === previous?.taskId);

	return task && task.status !== 'Done' ? taskSummary(state, task.id) : null;
}

export function resolveItem(
	state: MockState,
	item: MockItem,
	date: string,
	occurrence: MockOccurrence | undefined,
) {
	const activities = occurrence
		? occurrence.activities
		: item.activities.map((template) => ({
				id: template.id,
				title: template.title,
				isDone: false,
				position: template.position,
				isExtra: false,
			}));

	return {
		itemId: item.id,
		occurrenceId: occurrence?.id ?? null,
		name: occurrence?.name ?? item.name,
		startTime: occurrence?.startTime ?? item.startTime,
		endTime: occurrence?.endTime ?? item.endTime,
		kind: item.kind,
		status: occurrence?.status ?? 'Todo',
		task: taskSummary(state, occurrence?.taskId ?? null),
		suggestedTask: occurrence?.taskId ? null : suggestionFor(state, item, date),
		activities: item.kind === 'Activities' ? activities : null,
		isOneOff: false,
		isOverridden: Boolean(
			occurrence && (occurrence.name || occurrence.startTime || occurrence.endTime),
		),
	};
}

export function resolveOneOff(state: MockState, occurrence: MockOccurrence) {
	return {
		itemId: occurrence.id,
		occurrenceId: occurrence.id,
		name: occurrence.name ?? '',
		startTime: occurrence.startTime ?? '00:00',
		endTime: occurrence.endTime ?? '00:00',
		kind: occurrence.kind,
		status: occurrence.status,
		task: taskSummary(state, occurrence.taskId),
		suggestedTask: null,
		activities: occurrence.kind === 'Activities' ? occurrence.activities : null,
		isOneOff: true,
		isOverridden: false,
	};
}

const WEEKDAY_BY_INDEX: WeekdayName[] = [
	'Sunday',
	'Monday',
	'Tuesday',
	'Wednesday',
	'Thursday',
	'Friday',
	'Saturday',
];

export function weekdayOf(date: string): WeekdayName {
	const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
	return WEEKDAY_BY_INDEX[new Date(Date.UTC(year, month - 1, day)).getUTCDay()] ?? 'Monday';
}

export function resolveDay(state: MockState, date: string) {
	const routine = routineOn(state, date);

	if (!routine) {
		return { date, routine: null, items: [] };
	}

	const weekday = weekdayOf(date);
	const items = state.items
		.filter((item) => item.routineId === routine.id && item.days.includes(weekday))
		.flatMap((item) => {
			const occurrence = state.occurrences.find(
				(candidate) => candidate.routineItemId === item.id && candidate.date === date,
			);
			return occurrence?.isCancelled ? [] : [resolveItem(state, item, date, occurrence)];
		});
	const oneOffs = state.occurrences
		.filter(
			(occurrence) =>
				occurrence.date === date && occurrence.routineItemId === null && !occurrence.isCancelled,
		)
		.map((occurrence) => resolveOneOff(state, occurrence));

	return {
		date,
		routine,
		items: [...items, ...oneOffs].sort((a, b) => a.startTime.localeCompare(b.startTime)),
	};
}
