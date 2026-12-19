'use client';

import { useState } from 'react';
import { invalidateRoutines } from '@/hooks/use-routine';
import { invalidateSchedules, patchScheduleItem, patchScheduleTask } from '@/hooks/use-schedule';
import { useTranslation } from '@/hooks/use-translation';
import { getErrorMessage } from '@/lib/error-message';
import {
	addActivity,
	removeActivity,
	setActivityDone,
	setOccurrenceStatus,
	setOccurrenceTask,
} from '@/services/occurrence-service';
import { type ApplyScope, deleteItem } from '@/services/schedule-edit-service';
import {
	itemKey,
	type ScheduleActivity,
	type ScheduleItem,
	type TaskSummary,
	type WorkStatus,
} from '@/services/schedule-service';
import { linkTaskToNote, setTaskStatus } from '@/services/tasks-service';

export function useOccurrenceActions(date: string, item: ScheduleItem) {
	const { t } = useTranslation();
	const [error, setError] = useState<string | null>(null);
	const key = itemKey(item);
	const matches = (candidate: ScheduleItem) => itemKey(candidate) === key;

	async function run(
		optimistic: (() => void) | null,
		revert: (() => void) | null,
		request: () => Promise<unknown>,
		failure: string,
	) {
		setError(null);
		optimistic?.();

		try {
			await request();
			invalidateSchedules();
		} catch (caught) {
			revert?.();
			setError(getErrorMessage(caught, failure));
		}
	}

	function changeStatus(status: WorkStatus) {
		const previous = item.status;
		return run(
			() => patchScheduleItem(date, matches, (current) => ({ ...current, status })),
			() => patchScheduleItem(date, matches, (current) => ({ ...current, status: previous })),
			() => setOccurrenceStatus(date, item, status),
			t.calendar.detail.statusFailed,
		);
	}

	function chooseTask(task: TaskSummary | null) {
		const previous = { task: item.task, suggestedTask: item.suggestedTask };
		return run(
			() =>
				patchScheduleItem(date, matches, (current) => ({
					...current,
					task,
					suggestedTask: null,
				})),
			() => patchScheduleItem(date, matches, (current) => ({ ...current, ...previous })),
			() => setOccurrenceTask(date, item, task?.id ?? null),
			t.calendar.detail.taskFailed,
		);
	}

	function changeTaskStatus(status: WorkStatus) {
		const target = item.task;

		if (!target) {
			return Promise.resolve();
		}

		const previous = target.status;
		return run(
			() => patchScheduleTask(target.id, (task) => ({ ...task, status })),
			() => patchScheduleTask(target.id, (task) => ({ ...task, status: previous })),
			() => setTaskStatus(target.id, status),
			t.calendar.detail.taskStatusFailed,
		);
	}

	function linkNote(noteId: string | null) {
		const target = item.task;

		if (!target) {
			return Promise.resolve();
		}

		return run(null, null, () => linkTaskToNote(target.id, noteId), t.calendar.detail.noteFailed);
	}

	function toggleActivity(activity: ScheduleActivity) {
		const setDone = (isDone: boolean) =>
			patchScheduleItem(date, matches, (current) => ({
				...current,
				activities: (current.activities ?? []).map((candidate) =>
					candidate.id === activity.id ? { ...candidate, isDone } : candidate,
				),
			}));

		return run(
			() => setDone(!activity.isDone),
			() => setDone(activity.isDone),
			() => setActivityDone(date, item, activity.id, !activity.isDone),
			t.calendar.detail.activityFailed,
		);
	}

	function createActivity(title: string) {
		return run(null, null, () => addActivity(date, item, title), t.calendar.detail.activityFailed);
	}

	function deleteActivity(activity: ScheduleActivity) {
		if (!item.occurrenceId) {
			return Promise.resolve();
		}

		const occurrenceId = item.occurrenceId;
		return run(
			null,
			null,
			() => removeActivity(occurrenceId, activity.id),
			t.calendar.detail.activityFailed,
		);
	}

	function removeItem(scope: ApplyScope, onRemoved: () => void) {
		return run(
			null,
			null,
			async () => {
				await deleteItem(date, item, scope);
				invalidateRoutines();
				onRemoved();
			},
			t.calendar.form.removeFailed,
		);
	}

	return {
		error,
		clearError: () => setError(null),
		changeStatus,
		chooseTask,
		changeTaskStatus,
		linkNote,
		toggleActivity,
		createActivity,
		deleteActivity,
		removeItem,
	};
}
