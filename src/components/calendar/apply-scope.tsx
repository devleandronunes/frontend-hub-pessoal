'use client';

import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/use-translation';
import { addDays, formatDayMonth } from '@/lib/calendar-dates';
import { nextRoutineName } from '@/lib/routine-name';
import type { ApplyScope, ChangePreview } from '@/services/schedule-edit-service';
import type { RoutineRef } from '@/services/schedule-service';

export type PreviewState =
	| { status: 'idle' }
	| { status: 'loading' }
	| { status: 'ready'; preview: ChangePreview }
	| { status: 'failed'; message: string };

export function ApplyScopeField({
	date,
	routine,
	scope,
	onScopeChange,
	newRoutineName,
	onNewRoutineNameChange,
	newRoutineNameError,
	preview,
	locked,
	onlyThisDayBlocked = false,
	error,
}: {
	date: string;
	routine: RoutineRef;
	scope: ApplyScope;
	onScopeChange: (scope: ApplyScope) => void;
	newRoutineName: string;
	onNewRoutineNameChange: (name: string) => void;
	newRoutineNameError?: string;
	preview: PreviewState;
	locked: boolean;
	onlyThisDayBlocked?: boolean;
	error?: string | null;
}) {
	const { t, locale } = useTranslation();
	const form = t.calendar.form;
	const day = formatDayMonth(date, locale);
	const startsToday = routine.startDate === date;
	const options: { value: ApplyScope; label: string }[] = [
		{ value: 'OnlyThisDay', label: form.scopeOnlyThisDay },
		{ value: 'FromThisDay', label: form.scopeFromThisDay },
		{ value: 'WholeRoutine', label: form.scopeWholeRoutine },
	];

	const hints: Record<ApplyScope, string> = {
		OnlyThisDay: form.hintOnlyThisDay(day),
		FromThisDay: startsToday
			? form.hintFromFirstDay(routine.name)
			: form.hintFromThisDay(
					newRoutineName || nextRoutineName(routine.name),
					day,
					routine.name,
					formatDayMonth(addDays(date, -1), locale),
				),
		WholeRoutine: form.hintWholeRoutine(
			routine.name,
			t.calendar.period(
				formatDayMonth(routine.startDate, locale),
				routine.endDate ? formatDayMonth(routine.endDate, locale) : null,
			),
		),
	};

	return (
		<fieldset className='m-0 flex min-w-0 flex-col gap-2 border-0 p-0'>
			<legend className='mb-1 font-head text-sm'>{form.applyTo}</legend>

			{locked ? (
				<p className='text-muted-foreground text-xs'>{form.oneOffScope}</p>
			) : (
				options.map((option) => (
					<label
						key={option.value}
						className='flex cursor-pointer flex-col gap-0.5 rounded border-2 p-2 text-sm has-[:checked]:bg-accent has-[:checked]:outline-2 has-[:checked]:outline-primary'
					>
						<span className='flex items-center gap-2 font-medium'>
							<input
								type='radio'
								name='apply-scope'
								value={option.value}
								checked={scope === option.value}
								disabled={option.value === 'OnlyThisDay' && onlyThisDayBlocked}
								onChange={() => onScopeChange(option.value)}
								className='accent-primary'
							/>
							{option.label}
						</span>
						{scope === option.value && (
							<span className='pl-6 text-muted-foreground text-xs'>{hints[option.value]}</span>
						)}
						{option.value === 'OnlyThisDay' && onlyThisDayBlocked && (
							<span className='pl-6 text-muted-foreground text-xs'>{form.onlyThisDayBlocked}</span>
						)}
					</label>
				))
			)}

			{scope === 'FromThisDay' && !startsToday && !locked && (
				<div className='flex flex-col gap-1'>
					<label htmlFor='new-routine-name' className='font-head text-xs'>
						{form.newRoutineName}
					</label>
					<Input
						id='new-routine-name'
						value={newRoutineName}
						onChange={(event) => onNewRoutineNameChange(event.target.value)}
						aria-invalid={newRoutineNameError ? true : undefined}
						maxLength={80}
					/>
					{newRoutineNameError && <p className='text-destructive text-xs'>{newRoutineNameError}</p>}
				</div>
			)}

			{preview.status === 'loading' && (
				<p className='text-muted-foreground text-xs'>{form.previewLoading}</p>
			)}
			{preview.status === 'ready' && (
				<p role='status' className='rounded border-2 border-supernova-500 px-2 py-1 text-xs'>
					{form.previewSummary(
						preview.preview.newRoutineName,
						preview.preview.occurrencesRepointed,
					)}
				</p>
			)}
			{preview.status === 'failed' && <p className='text-destructive text-xs'>{preview.message}</p>}
			{error && <p className='text-destructive text-xs'>{error}</p>}
		</fieldset>
	);
}
