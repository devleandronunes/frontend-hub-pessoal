import { apiClient } from '@/lib/api-client';

export type WorkStatus = 'Todo' | 'InProgress' | 'Done';

export type ItemKind = 'Task' | 'Activities';

export const WEEKDAY_NAMES = [
	'Monday',
	'Tuesday',
	'Wednesday',
	'Thursday',
	'Friday',
	'Saturday',
	'Sunday',
] as const;

export type WeekdayName = (typeof WEEKDAY_NAMES)[number];

export type TaskSummary = {
	id: string;
	title: string;
	description: string;
	status: WorkStatus;
	noteId: string | null;
	createdAt: string;
	updatedAt: string;
};

export type ScheduleActivity = {
	id: string;
	title: string;
	isDone: boolean;
	position: number;
	isExtra: boolean;
};

export type ScheduleItem = {
	itemId: string;
	occurrenceId: string | null;
	name: string;
	startTime: string;
	endTime: string;
	kind: ItemKind;
	status: WorkStatus;
	task: TaskSummary | null;
	suggestedTask: TaskSummary | null;
	activities: ScheduleActivity[] | null;
	isOneOff: boolean;
	isOverridden: boolean;
};

export type RoutineRef = {
	id: string;
	name: string;
	startDate: string;
	endDate: string | null;
};

export type ScheduleDay = {
	date: string;
	routine: RoutineRef | null;
	items: ScheduleItem[];
};

export type Schedule = {
	days: ScheduleDay[];
};

export function itemKey(item: ScheduleItem): string {
	return item.itemId;
}

export async function getSchedule(from: string, to: string): Promise<Schedule> {
	const { data } = await apiClient.get<Schedule>('/schedule', { params: { from, to } });
	return data;
}
