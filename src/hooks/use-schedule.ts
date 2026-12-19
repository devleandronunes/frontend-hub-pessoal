'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { getErrorMessage } from '@/lib/error-message';
import { getMessages } from '@/lib/i18n';
import {
	getSchedule,
	type Schedule,
	type ScheduleItem,
	type TaskSummary,
} from '@/services/schedule-service';

type Entry = {
	data: Schedule | null;
	error: string | null;
	loading: boolean;
	stale: boolean;
};

const EMPTY_ENTRY: Entry = { data: null, error: null, loading: false, stale: false };

const entries = new Map<string, Entry>();
const listeners = new Set<() => void>();

function keyOf(from: string, to: string) {
	return `${from}:${to}`;
}

function setEntry(key: string, entry: Entry) {
	entries.set(key, entry);
	for (const listener of listeners) {
		listener();
	}
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export async function loadSchedule(from: string, to: string) {
	const key = keyOf(from, to);
	const current = entries.get(key) ?? EMPTY_ENTRY;

	if (current.loading) {
		return;
	}

	setEntry(key, { ...current, loading: true, error: null });

	try {
		const data = await getSchedule(from, to);
		setEntry(key, { data, error: null, loading: false, stale: false });
	} catch (error) {
		setEntry(key, {
			data: current.data,
			error: getErrorMessage(error, getMessages().calendar.loadFailed),
			loading: false,
			stale: false,
		});
	}
}

export function invalidateSchedules() {
	for (const [key, entry] of entries) {
		entries.set(key, { ...entry, stale: true });
	}
	for (const listener of listeners) {
		listener();
	}
}

export function patchScheduleItem(
	date: string,
	match: (item: ScheduleItem) => boolean,
	update: (item: ScheduleItem) => ScheduleItem,
) {
	for (const [key, entry] of entries) {
		if (!entry.data) {
			continue;
		}

		const days = entry.data.days.map((day) =>
			day.date === date
				? { ...day, items: day.items.map((item) => (match(item) ? update(item) : item)) }
				: day,
		);
		entries.set(key, { ...entry, data: { days } });
	}
	for (const listener of listeners) {
		listener();
	}
}

export function patchScheduleTask(taskId: string, update: (task: TaskSummary) => TaskSummary) {
	for (const [key, entry] of entries) {
		if (!entry.data) {
			continue;
		}

		const days = entry.data.days.map((day) => ({
			...day,
			items: day.items.map((item) => ({
				...item,
				task: item.task?.id === taskId ? update(item.task) : item.task,
				suggestedTask:
					item.suggestedTask?.id === taskId ? update(item.suggestedTask) : item.suggestedTask,
			})),
		}));
		entries.set(key, { ...entry, data: { days } });
	}
	for (const listener of listeners) {
		listener();
	}
}

export function prefetchSchedule(from: string, to: string) {
	const entry = entries.get(keyOf(from, to));

	if (!entry?.data && !entry?.loading) {
		loadSchedule(from, to);
	}
}

export function useSchedule(from: string, to: string) {
	const key = keyOf(from, to);
	const entry = useSyncExternalStore(
		subscribe,
		() => entries.get(key) ?? EMPTY_ENTRY,
		() => EMPTY_ENTRY,
	);
	const needsLoad = !entry.data || entry.stale;

	useEffect(() => {
		if (needsLoad && !entries.get(key)?.loading) {
			loadSchedule(from, to);
		}
	}, [key, from, to, needsLoad]);

	const reload = useCallback(() => loadSchedule(from, to), [from, to]);

	return {
		schedule: entry.data,
		error: entry.error,
		loading: entry.loading,
		isInitialLoad: !entry.data && !entry.error,
		reload,
	};
}
