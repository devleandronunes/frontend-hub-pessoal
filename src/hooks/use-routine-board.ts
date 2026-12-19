'use client';

import { useCallback, useEffect, useState } from 'react';
import { invalidateRoutines } from '@/hooks/use-routine';
import { invalidateSchedules } from '@/hooks/use-schedule';
import { useTranslation } from '@/hooks/use-translation';
import { getErrorMessage } from '@/lib/error-message';
import {
	getRoutine,
	getRoutines,
	type RoutineDetail,
	type RoutineSummary,
} from '@/services/routines-service';

export type RoutineEntry = { summary: RoutineSummary; detail: RoutineDetail };

export function useRoutineBoard() {
	const { t } = useTranslation();
	const [entries, setEntries] = useState<RoutineEntry[] | null>(null);
	const [error, setError] = useState<string | null>(null);
	const failureMessage = t.calendar.routines.loadFailed;

	const load = useCallback(async () => {
		setError(null);

		try {
			const summaries = await getRoutines();
			setEntries(
				await Promise.all(
					summaries.map(async (summary) => ({ summary, detail: await getRoutine(summary.id) })),
				),
			);
		} catch (caught) {
			setError(getErrorMessage(caught, failureMessage));
		}
	}, [failureMessage]);

	useEffect(() => {
		load();
	}, [load]);

	const reload = useCallback(() => {
		invalidateRoutines();
		invalidateSchedules();
		load();
	}, [load]);

	return { entries, error, reload };
}
