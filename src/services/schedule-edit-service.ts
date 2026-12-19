import { apiClient } from '@/lib/api-client';
import {
	type ItemKind,
	itemKey,
	type ScheduleDay,
	type ScheduleItem,
	type WeekdayName,
} from '@/services/schedule-service';

export type ApplyScope = 'OnlyThisDay' | 'FromThisDay' | 'WholeRoutine';

export type ItemInput = {
	name: string;
	startTime: string;
	endTime: string;
	days?: WeekdayName[];
	kind?: ItemKind;
	activities?: string[];
	taskId?: string | null;
	newRoutineName?: string;
};

export type ChangePreview = {
	effectiveScope: ApplyScope;
	splitsRoutine: boolean;
	routineName: string;
	routineNewEndDate: string | null;
	newRoutineName: string | null;
	newRoutineStartDate: string | null;
	newRoutineEndDate: string | null;
	occurrencesRepointed: number;
	occurrencesDeleted: number;
};

export type PreviewRequest =
	| { action: 'Create'; date: string; scope: ApplyScope; input: ItemInput }
	| { action: 'Update'; date: string; item: ScheduleItem; scope: ApplyScope; input: ItemInput }
	| { action: 'Delete'; date: string; item: ScheduleItem; scope: ApplyScope };

export async function createItem(
	date: string,
	scope: ApplyScope,
	input: ItemInput,
): Promise<ScheduleDay> {
	const { data } = await apiClient.post<ScheduleDay>('/schedule/items', { date, scope, ...input });
	return data;
}

export async function updateItem(
	date: string,
	item: ScheduleItem,
	scope: ApplyScope,
	input: Omit<ItemInput, 'taskId'>,
): Promise<ScheduleDay> {
	const { data } = await apiClient.put<ScheduleDay>(`/schedule/${date}/items/${itemKey(item)}`, {
		scope,
		...input,
	});
	return data;
}

export async function deleteItem(
	date: string,
	item: ScheduleItem,
	scope: ApplyScope,
): Promise<void> {
	await apiClient.delete(`/schedule/${date}/items/${itemKey(item)}`, { params: { scope } });
}

export async function previewChange(request: PreviewRequest): Promise<ChangePreview> {
	const body =
		request.action === 'Create'
			? { action: request.action, date: request.date, scope: request.scope, ...request.input }
			: request.action === 'Update'
				? {
						action: request.action,
						date: request.date,
						itemId: itemKey(request.item),
						scope: request.scope,
						...request.input,
					}
				: {
						action: request.action,
						date: request.date,
						itemId: itemKey(request.item),
						scope: request.scope,
					};
	const { data } = await apiClient.post<ChangePreview>('/schedule/preview', body);
	return data;
}
