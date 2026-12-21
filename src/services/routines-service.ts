import { apiClient } from '@/lib/api-client';
import type { ItemKind, RoutineRef, WeekdayName } from '@/services/schedule-service';

export type RoutineActivity = {
	id: string;
	title: string;
	position: number;
};

export type RoutineItem = {
	id: string;
	routineId: string;
	name: string;
	startTime: string;
	endTime: string;
	days: WeekdayName[];
	kind: ItemKind;
	activities: RoutineActivity[];
};

export type RoutineDetail = RoutineRef & {
	occurrenceCount: number;
	createdAt: string;
	updatedAt: string;
	items: RoutineItem[];
};

export async function getRoutine(id: string): Promise<RoutineDetail> {
	const { data } = await apiClient.get<RoutineDetail>(`/routines/${id}`);
	return data;
}

export type RoutineSummary = RoutineRef & {
	itemCount: number;
	occurrenceCount: number;
	createdAt: string;
	updatedAt: string;
};

export type RoutineInput = {
	name: string;
	startDate: string;
	endDate: string | null;
};

export async function getRoutines(): Promise<RoutineSummary[]> {
	const { data } = await apiClient.get<RoutineSummary[]>('/routines');
	return data;
}

export async function createRoutine(input: RoutineInput): Promise<RoutineSummary> {
	const { data } = await apiClient.post<RoutineSummary>('/routines', input);
	return data;
}

export async function updateRoutine(id: string, input: RoutineInput): Promise<RoutineSummary> {
	const { data } = await apiClient.put<RoutineSummary>(`/routines/${id}`, input);
	return data;
}

export async function duplicateRoutine(id: string, input: RoutineInput): Promise<RoutineDetail> {
	const { data } = await apiClient.post<RoutineDetail>(`/routines/${id}/duplicate`, input);
	return data;
}

export async function deleteRoutine(id: string): Promise<void> {
	await apiClient.delete(`/routines/${id}`);
}
