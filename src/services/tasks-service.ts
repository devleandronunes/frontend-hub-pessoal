import { apiClient } from '@/lib/api-client';
import type { WorkStatus } from '@/services/schedule-service';

export type HubTask = {
	id: string;
	title: string;
	description: string;
	status: WorkStatus;
	noteId: string | null;
	createdAt: string;
	updatedAt: string;
};

export type TaskInput = {
	title: string;
	description?: string;
	noteId?: string | null;
};

export async function getTasks(): Promise<HubTask[]> {
	const { data } = await apiClient.get<HubTask[]>('/tasks');
	return data;
}

export async function getTask(id: string): Promise<HubTask> {
	const { data } = await apiClient.get<HubTask>(`/tasks/${id}`);
	return data;
}

export async function createTask(input: TaskInput): Promise<HubTask> {
	const { data } = await apiClient.post<HubTask>('/tasks', input);
	return data;
}

export async function updateTask(id: string, input: TaskInput): Promise<HubTask> {
	const { data } = await apiClient.put<HubTask>(`/tasks/${id}`, input);
	return data;
}

export async function setTaskStatus(id: string, status: WorkStatus): Promise<HubTask> {
	const { data } = await apiClient.patch<HubTask>(`/tasks/${id}/status`, { status });
	return data;
}

export async function linkTaskToNote(id: string, noteId: string | null): Promise<HubTask> {
	const task = await getTask(id);
	return updateTask(id, { title: task.title, description: task.description, noteId });
}
