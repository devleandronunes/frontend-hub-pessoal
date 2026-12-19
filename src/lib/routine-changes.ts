import { sortDays } from '@/lib/weekday-format';
import type { RoutineDetail, RoutineItem } from '@/services/routines-service';

export type RoutineChange =
	| { type: 'changed'; before: RoutineItem; after: RoutineItem }
	| { type: 'added'; item: RoutineItem }
	| { type: 'removed'; item: RoutineItem };

function signature(item: RoutineItem) {
	return `${item.startTime}-${item.endTime}|${sortDays(item.days).join(',')}`;
}

export function compareRoutines(previous: RoutineDetail, current: RoutineDetail): RoutineChange[] {
	const changes: RoutineChange[] = [];

	for (const item of current.items) {
		const before = previous.items.find((candidate) => candidate.name === item.name);

		if (!before) {
			changes.push({ type: 'added', item });
		} else if (signature(before) !== signature(item)) {
			changes.push({ type: 'changed', before, after: item });
		}
	}

	for (const item of previous.items) {
		if (!current.items.some((candidate) => candidate.name === item.name)) {
			changes.push({ type: 'removed', item });
		}
	}

	return changes;
}
