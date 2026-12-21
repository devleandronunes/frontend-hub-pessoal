import { expect, test } from '@playwright/test';
import {
	addDays,
	diffInDays,
	isIsoDate,
	isoWeekNumber,
	startOfWeek,
	timeToMinutes,
	weekDates,
	weekdayIndex,
} from '@/lib/calendar-dates';
import { placeItems } from '@/lib/calendar-layout';
import type { ScheduleItem } from '@/services/schedule-service';

function item(name: string, startTime: string, endTime: string): ScheduleItem {
	return {
		itemId: name,
		occurrenceId: null,
		name,
		startTime,
		endTime,
		kind: 'Task',
		status: 'Todo',
		task: null,
		suggestedTask: null,
		activities: [],
		isOneOff: false,
		isOverridden: false,
	};
}

test('calcula a semana de segunda a domingo', () => {
	expect(startOfWeek('2026-12-18')).toBe('2026-12-14');
	expect(startOfWeek('2026-12-20')).toBe('2026-12-14');
	expect(startOfWeek('2026-12-14')).toBe('2026-12-14');
	expect(weekDates('2026-12-18')).toEqual([
		'2026-12-14',
		'2026-12-15',
		'2026-12-16',
		'2026-12-17',
		'2026-12-18',
		'2026-12-19',
		'2026-12-20',
	]);
	expect(weekdayIndex('2026-12-14')).toBe(0);
	expect(weekdayIndex('2026-12-20')).toBe(6);
});

test('soma dias atravessando mês e ano', () => {
	expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
	expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
	expect(diffInDays('2026-12-24', '2026-12-31')).toBe(7);
});

test('numera a semana pela regra ISO', () => {
	expect(isoWeekNumber('2026-12-14')).toBe(51);
	expect(isoWeekNumber('2026-01-01')).toBe(1);
	expect(isoWeekNumber('2027-01-01')).toBe(53);
	expect(isoWeekNumber('2024-12-30')).toBe(1);
});

test('valida datas ISO e horários', () => {
	expect(isIsoDate('2026-12-18')).toBe(true);
	expect(isIsoDate('2026-02-30')).toBe(false);
	expect(isIsoDate('18/12/2026')).toBe(false);
	expect(isIsoDate(null)).toBe(false);
	expect(timeToMinutes('09:30')).toBe(570);
});

test('distribui itens sobrepostos em faixas lado a lado', () => {
	const placed = placeItems([
		item('A', '09:00', '10:00'),
		item('B', '09:30', '10:30'),
		item('C', '11:00', '12:00'),
		item('Fora', '03:00', '04:00'),
	]);

	expect(placed.map((entry) => [entry.item.name, entry.lane, entry.lanes])).toEqual([
		['A', 0, 2],
		['B', 1, 2],
		['C', 0, 1],
	]);
});
