import { addDays, diffInDays } from '@/lib/calendar-dates';
import type { RoutineRef } from '@/services/schedule-service';

export type RoutineStatus = 'Scheduled' | 'Current' | 'Ended';

export function routineStatus(routine: RoutineRef, today: string): RoutineStatus {
	if (routine.startDate > today) {
		return 'Scheduled';
	}

	return routine.endDate !== null && routine.endDate < today ? 'Ended' : 'Current';
}

export function sortRecentFirst<T extends RoutineRef>(routines: T[]): T[] {
	return [...routines].sort((a, b) => b.startDate.localeCompare(a.startDate));
}

export function previousRoutine<T extends RoutineRef>(
	routines: T[],
	routine: RoutineRef,
): T | null {
	return (
		sortRecentFirst(routines).find((candidate) => candidate.startDate < routine.startDate) ?? null
	);
}

export function findOverlap<T extends RoutineRef>(
	routines: T[],
	startDate: string,
	endDate: string | null,
	ignoreId: string | null,
): T | null {
	return (
		routines.find(
			(routine) =>
				routine.id !== ignoreId &&
				routine.startDate <= (endDate ?? '9999-12-31') &&
				(routine.endDate ?? '9999-12-31') >= startDate,
		) ?? null
	);
}

export function uncoveredDays(
	before: Pick<RoutineRef, 'startDate' | 'endDate'>,
	after: Pick<RoutineRef, 'startDate' | 'endDate'>,
): { count: number } | { from: string } | null {
	if (before.endDate === null && after.endDate !== null) {
		return { from: addDays(after.endDate, 1) };
	}

	if (before.endDate === null) {
		return null;
	}

	let count = 0;

	if (after.startDate > before.startDate) {
		count += Math.min(
			diffInDays(before.startDate, after.startDate),
			diffInDays(before.startDate, before.endDate) + 1,
		);
	}

	if (after.endDate !== null && after.endDate < before.endDate) {
		count += Math.min(
			diffInDays(after.endDate, before.endDate),
			diffInDays(before.startDate, before.endDate) + 1,
		);
	}

	return count > 0 ? { count } : null;
}
