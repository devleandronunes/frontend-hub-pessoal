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
