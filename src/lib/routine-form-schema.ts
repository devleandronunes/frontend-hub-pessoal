import { z } from 'zod';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const routineFormSchema = z
	.object({
		name: z.string().trim().min(1, 'nameRequired').max(80, 'nameTooLong'),
		startDate: z.string().regex(DATE_PATTERN, 'startRequired'),
		endDate: z.string(),
	})
	.superRefine((value, context) => {
		if (value.endDate !== '' && !DATE_PATTERN.test(value.endDate)) {
			context.addIssue({ code: 'custom', path: ['endDate'], message: 'endInvalid' });
			return;
		}

		if (
			value.endDate !== '' &&
			DATE_PATTERN.test(value.startDate) &&
			value.endDate < value.startDate
		) {
			context.addIssue({ code: 'custom', path: ['endDate'], message: 'endBeforeStart' });
		}
	});

export type RoutineFormValues = z.infer<typeof routineFormSchema>;

export type RoutineFormErrorCode =
	| 'nameRequired'
	| 'nameTooLong'
	| 'startRequired'
	| 'endInvalid'
	| 'endBeforeStart';

export type RoutineFormErrors = Partial<Record<keyof RoutineFormValues, RoutineFormErrorCode>>;

export function validateRoutineForm(values: RoutineFormValues): {
	data: RoutineFormValues | null;
	errors: RoutineFormErrors;
} {
	const result = routineFormSchema.safeParse(values);

	if (result.success) {
		return { data: result.data, errors: {} };
	}

	const errors: RoutineFormErrors = {};

	for (const issue of result.error.issues) {
		const field = issue.path[0] as keyof RoutineFormValues | undefined;

		if (field && !errors[field]) {
			errors[field] = issue.message as RoutineFormErrorCode;
		}
	}

	return { data: null, errors };
}
