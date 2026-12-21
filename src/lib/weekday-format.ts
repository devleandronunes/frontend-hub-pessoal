import { WEEKDAY_NAMES, type WeekdayName } from '@/services/schedule-service';

export type WeekdayLabels = {
	names: Record<WeekdayName, string>;
	everyDay: string;
	range: (first: string, last: string) => string;
};

export function sortDays(days: WeekdayName[]): WeekdayName[] {
	return [...days].sort((a, b) => WEEKDAY_NAMES.indexOf(a) - WEEKDAY_NAMES.indexOf(b));
}

export function describeDays(days: WeekdayName[], labels: WeekdayLabels): string {
	const sorted = sortDays(days);
	const first = sorted[0];
	const last = sorted[sorted.length - 1];

	if (!first || !last) {
		return '';
	}

	if (sorted.length === 7) {
		return labels.everyDay;
	}

	const isConsecutive =
		WEEKDAY_NAMES.indexOf(last) - WEEKDAY_NAMES.indexOf(first) + 1 === sorted.length;

	if (isConsecutive && sorted.length >= 3) {
		return labels.range(labels.names[first], labels.names[last]);
	}

	return sorted.map((day) => labels.names[day]).join(', ');
}
