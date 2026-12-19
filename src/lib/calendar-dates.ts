import type { Locale } from '@/lib/i18n';
import { WEEKDAY_NAMES, type WeekdayName } from '@/services/schedule-service';

const DAY_IN_MS = 86_400_000;

export function toIsoDate(date: Date): string {
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${date.getFullYear()}-${month}-${day}`;
}

function isoParts(iso: string): [number, number, number] {
	const [year = 0, month = 1, day = 1] = iso.split('-').map(Number);
	return [year, month, day];
}

export function parseIsoDate(iso: string): Date {
	const [year, month, day] = isoParts(iso);
	return new Date(year, month - 1, day);
}

export function isIsoDate(value: string | null | undefined): value is string {
	if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
		return false;
	}

	return toIsoDate(parseIsoDate(value)) === value;
}

export function todayIso(): string {
	return toIsoDate(new Date());
}

export function addDays(iso: string, amount: number): string {
	const date = parseIsoDate(iso);
	date.setDate(date.getDate() + amount);
	return toIsoDate(date);
}

export function diffInDays(from: string, to: string): number {
	const [fromYear, fromMonth, fromDay] = isoParts(from);
	const [toYear, toMonth, toDay] = isoParts(to);
	const start = Date.UTC(fromYear, fromMonth - 1, fromDay);
	const end = Date.UTC(toYear, toMonth - 1, toDay);
	return Math.round((end - start) / DAY_IN_MS);
}

export function weekdayIndex(iso: string): number {
	return (parseIsoDate(iso).getDay() + 6) % 7;
}

export function weekdayName(iso: string): WeekdayName {
	return WEEKDAY_NAMES[weekdayIndex(iso)] ?? 'Monday';
}

export function startOfWeek(iso: string): string {
	return addDays(iso, -weekdayIndex(iso));
}

export function weekDates(iso: string): string[] {
	const start = startOfWeek(iso);
	return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

export function isoWeekNumber(iso: string): number {
	const date = parseIsoDate(iso);
	date.setDate(date.getDate() + 3 - weekdayIndex(iso));
	const firstThursday = new Date(date.getFullYear(), 0, 4);
	const offset = (firstThursday.getDay() + 6) % 7;
	firstThursday.setDate(firstThursday.getDate() - offset + 3);
	return 1 + Math.round((date.getTime() - firstThursday.getTime()) / (7 * DAY_IN_MS));
}

export function timeToMinutes(time: string): number {
	const [hours = 0, minutes = 0] = time.split(':').map(Number);
	return hours * 60 + minutes;
}

export function minutesToTime(minutes: number): string {
	const hours = String(Math.floor(minutes / 60)).padStart(2, '0');
	const rest = String(minutes % 60).padStart(2, '0');
	return `${hours}:${rest}`;
}

export function nowMinutes(now: Date): number {
	return now.getHours() * 60 + now.getMinutes();
}

export function formatDayMonth(iso: string, locale: Locale): string {
	return new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' }).format(
		parseIsoDate(iso),
	);
}

export function formatFullDate(iso: string, locale: Locale): string {
	return new Intl.DateTimeFormat(locale, {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
	}).format(parseIsoDate(iso));
}
