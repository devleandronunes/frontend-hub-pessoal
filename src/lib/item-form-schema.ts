import { z } from 'zod';
import { WEEKDAY_NAMES } from '@/services/schedule-service';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const itemFormSchema = z
	.object({
		name: z.string().trim().min(1, 'nameRequired').max(120, 'nameTooLong'),
		startTime: z.string().regex(TIME_PATTERN, 'timeInvalid'),
		endTime: z.string().regex(TIME_PATTERN, 'timeInvalid'),
		days: z.array(z.enum(WEEKDAY_NAMES)),
		kind: z.enum(['Task', 'Activities']),
		activities: z.array(z.string().trim().min(1, 'activityRequired').max(120, 'activityTooLong')),
		scope: z.enum(['OnlyThisDay', 'FromThisDay', 'WholeRoutine']),
		newRoutineName: z.string().trim().max(80, 'routineNameTooLong'),
		taskId: z.string(),
	})
	.superRefine((value, context) => {
		if (
			TIME_PATTERN.test(value.startTime) &&
			TIME_PATTERN.test(value.endTime) &&
			value.endTime <= value.startTime
		) {
			context.addIssue({ code: 'custom', path: ['endTime'], message: 'endAfterStart' });
		}

		if (value.scope !== 'OnlyThisDay' && value.days.length === 0) {
			context.addIssue({ code: 'custom', path: ['days'], message: 'daysRequired' });
		}

		if (value.scope === 'FromThisDay' && value.newRoutineName.length === 0) {
			context.addIssue({
				code: 'custom',
				path: ['newRoutineName'],
				message: 'routineNameRequired',
			});
		}
	});

export type ItemFormValues = z.infer<typeof itemFormSchema>;

export type ItemFormErrorCode =
	| 'nameRequired'
	| 'nameTooLong'
	| 'timeInvalid'
	| 'endAfterStart'
	| 'daysRequired'
	| 'activityRequired'
	| 'activityTooLong'
	| 'routineNameRequired'
	| 'routineNameTooLong';

export type ItemFormErrors = Partial<Record<keyof ItemFormValues, ItemFormErrorCode>>;

export function validateItemForm(values: ItemFormValues): {
	data: ItemFormValues | null;
	errors: ItemFormErrors;
} {
	const result = itemFormSchema.safeParse(values);

	if (result.success) {
		return { data: result.data, errors: {} };
	}

	const errors: ItemFormErrors = {};

	for (const issue of result.error.issues) {
		const field = issue.path[0] as keyof ItemFormValues | undefined;

		if (field && !errors[field]) {
			errors[field] = issue.message as ItemFormErrorCode;
		}
	}

	return { data: null, errors };
}
