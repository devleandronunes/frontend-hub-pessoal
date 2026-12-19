import { apiClient } from '@/lib/api-client';
import { itemKey, type ScheduleItem, type WorkStatus } from '@/services/schedule-service';

function itemPath(date: string, item: ScheduleItem) {
	return `/schedule/${date}/items/${itemKey(item)}`;
}

export async function setOccurrenceStatus(
	date: string,
	item: ScheduleItem,
	status: WorkStatus,
): Promise<void> {
	await apiClient.patch(`${itemPath(date, item)}/status`, { status });
}

export async function setOccurrenceTask(
	date: string,
	item: ScheduleItem,
	taskId: string | null,
): Promise<void> {
	await apiClient.put(`${itemPath(date, item)}/task`, { taskId });
}

export async function setActivityDone(
	date: string,
	item: ScheduleItem,
	activityId: string,
	isDone: boolean,
): Promise<void> {
	await apiClient.patch(`${itemPath(date, item)}/activities/${activityId}`, { isDone });
}

export async function addActivity(date: string, item: ScheduleItem, title: string): Promise<void> {
	await apiClient.post(`${itemPath(date, item)}/activities`, { title });
}

export async function removeActivity(occurrenceId: string, activityId: string): Promise<void> {
	await apiClient.delete(`/occurrences/${occurrenceId}/activities/${activityId}`);
}
