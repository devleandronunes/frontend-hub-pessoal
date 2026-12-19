import { expect, test } from '@playwright/test';
import { validateItemForm } from '@/lib/item-form-schema';
import { nextRoutineName } from '@/lib/routine-name';

const valid = {
	name: 'Estudar C#',
	startTime: '09:00',
	endTime: '10:00',
	days: ['Monday' as const],
	kind: 'Task' as const,
	activities: [],
	scope: 'WholeRoutine' as const,
	newRoutineName: 'Rotina B',
	taskId: '',
};

test('aceita um formulário válido', () => {
	const result = validateItemForm(valid);

	expect(result.data?.name).toBe('Estudar C#');
	expect(result.errors).toEqual({});
});

test('exige nome, horário no formato HH:MM e fim depois do início', () => {
	expect(validateItemForm({ ...valid, name: '   ' }).errors.name).toBe('nameRequired');
	expect(validateItemForm({ ...valid, startTime: '9h' }).errors.startTime).toBe('timeInvalid');
	expect(validateItemForm({ ...valid, endTime: '09:00' }).errors.endTime).toBe('endAfterStart');
	expect(validateItemForm({ ...valid, endTime: '08:30' }).errors.endTime).toBe('endAfterStart');
});

test('exige ao menos um dia, exceto em "Só este dia"', () => {
	expect(validateItemForm({ ...valid, days: [] }).errors.days).toBe('daysRequired');
	expect(validateItemForm({ ...valid, days: [], scope: 'OnlyThisDay' }).errors).toEqual({});
});

test('exige nome da nova rotina em "Deste dia em diante" e atividade preenchida', () => {
	expect(
		validateItemForm({ ...valid, scope: 'FromThisDay', newRoutineName: '  ' }).errors
			.newRoutineName,
	).toBe('routineNameRequired');
	expect(
		validateItemForm({ ...valid, kind: 'Activities', activities: ['Ler e-mail', ' '] }).errors
			.activities,
	).toBe('activityRequired');
});

test('sugere o nome da próxima rotina', () => {
	expect(nextRoutineName('Rotina A')).toBe('Rotina B');
	expect(nextRoutineName('Rotina Z')).toBe('Rotina Z 2');
	expect(nextRoutineName('Rotina 3')).toBe('Rotina 4');
	expect(nextRoutineName('Inverno')).toBe('Inverno 2');
});
