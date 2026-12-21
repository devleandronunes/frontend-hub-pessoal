import { expect, test } from '@playwright/test';
import { compareRoutines } from '@/lib/routine-changes';
import { findOverlap, routineStatus, uncoveredDays } from '@/lib/routine-status';
import type { RoutineDetail, RoutineItem } from '@/services/routines-service';

function item(
	name: string,
	startTime: string,
	endTime: string,
	days: RoutineItem['days'],
): RoutineItem {
	return {
		id: `${name}-${startTime}`,
		routineId: 'r',
		name,
		startTime,
		endTime,
		days,
		kind: 'Task',
		activities: [],
	};
}

function routine(items: RoutineItem[]): RoutineDetail {
	return {
		id: 'r',
		name: 'R',
		startDate: '2026-12-14',
		endDate: null,
		occurrenceCount: 0,
		createdAt: '2026-12-10T12:00:00Z',
		updatedAt: '2026-12-10T12:00:00Z',
		items,
	};
}

const weekdays: RoutineItem['days'] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

test('lista horário alterado, item incluído e item removido', () => {
	const previous = routine([
		item('Estudar C#', '09:00', '10:00', weekdays),
		item('Faculdade', '14:00', '16:00', ['Saturday']),
		item('Trabalhar', '10:30', '17:00', weekdays),
	]);
	const current = routine([
		item('Estudar C#', '08:00', '10:00', weekdays),
		item('Trabalhar', '10:30', '17:00', weekdays),
		item('Guitarra', '19:00', '20:00', ['Monday']),
	]);

	expect(compareRoutines(previous, current).map((change) => change.type)).toEqual([
		'changed',
		'added',
		'removed',
	]);
});

test('não acusa mudança quando só a ordem dos dias difere', () => {
	const previous = routine([item('Estudar C#', '09:00', '10:00', ['Friday', 'Monday'])]);
	const current = routine([item('Estudar C#', '09:00', '10:00', ['Monday', 'Friday'])]);

	expect(compareRoutines(previous, current)).toEqual([]);
});

test('classifica a rotina em agendada, vigente ou encerrada', () => {
	const period = { id: 'a', name: 'A', startDate: '2026-12-14', endDate: '2026-12-23' };

	expect(routineStatus(period, '2026-12-13')).toBe('Scheduled');
	expect(routineStatus(period, '2026-12-14')).toBe('Current');
	expect(routineStatus(period, '2026-12-23')).toBe('Current');
	expect(routineStatus(period, '2026-12-24')).toBe('Ended');
	expect(routineStatus({ ...period, endDate: null }, '2030-01-01')).toBe('Current');
});

test('detecta sobreposição, inclusive com rotina sem fim', () => {
	const routines = [
		{ id: 'a', name: 'A', startDate: '2026-12-14', endDate: '2026-12-23' },
		{ id: 'b', name: 'B', startDate: '2026-12-30', endDate: null },
	];

	expect(findOverlap(routines, '2026-12-24', '2026-12-29', null)).toBeNull();
	expect(findOverlap(routines, '2026-12-20', '2026-12-25', null)?.id).toBe('a');
	expect(findOverlap(routines, '2026-12-24', null, null)?.id).toBe('b');
	expect(findOverlap(routines, '2026-12-14', '2026-12-23', 'a')).toBeNull();
});

test('conta os dias que ficam sem rotina ao encurtar a vigência', () => {
	const before = { startDate: '2026-12-14', endDate: '2026-12-23' };

	expect(uncoveredDays(before, { startDate: '2026-12-14', endDate: '2026-12-20' })).toEqual({
		count: 3,
	});
	expect(uncoveredDays(before, { startDate: '2026-12-16', endDate: '2026-12-23' })).toEqual({
		count: 2,
	});
	expect(uncoveredDays(before, before)).toBeNull();
	expect(
		uncoveredDays({ ...before, endDate: null }, { startDate: '2026-12-14', endDate: '2026-12-20' }),
	).toEqual({
		from: '2026-12-21',
	});
});
