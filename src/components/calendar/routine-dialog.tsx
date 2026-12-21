'use client';

import { useMemo, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { RoutineEntry } from '@/hooks/use-routine-board';
import { useTranslation } from '@/hooks/use-translation';
import { ApiError } from '@/lib/api-client';
import { addDays, formatDayMonth } from '@/lib/calendar-dates';
import { getErrorMessage } from '@/lib/error-message';
import { type RoutineFormValues, validateRoutineForm } from '@/lib/routine-form-schema';
import { nextRoutineName } from '@/lib/routine-name';
import { findOverlap, sortRecentFirst, uncoveredDays } from '@/lib/routine-status';
import {
	createRoutine,
	duplicateRoutine,
	type RoutineInput,
	updateRoutine,
} from '@/services/routines-service';

export type RoutineDialogState =
	| { mode: 'create'; startDate?: string }
	| { mode: 'duplicate'; routineId: string }
	| { mode: 'edit'; routineId: string };

export function RoutineDialog({
	state,
	entries,
	today,
	onClose,
	onSaved,
}: {
	state: RoutineDialogState | null;
	entries: RoutineEntry[];
	today: string | null;
	onClose: () => void;
	onSaved: () => void;
}) {
	return (
		<AlertDialog open={state !== null} onOpenChange={(open) => !open && onClose()}>
			<AlertDialogContent>
				{state && <RoutineForm state={state} entries={entries} today={today} onSaved={onSaved} />}
			</AlertDialogContent>
		</AlertDialog>
	);
}

function RoutineForm({
	state,
	entries,
	today,
	onSaved,
}: {
	state: RoutineDialogState;
	entries: RoutineEntry[];
	today: string | null;
	onSaved: () => void;
}) {
	const { t, locale } = useTranslation();
	const text = t.calendar.routines.dialog;
	const source =
		state.mode === 'create'
			? null
			: (entries.find((entry) => entry.summary.id === state.routineId) ?? null);
	const latest = sortRecentFirst(entries.map((entry) => entry.detail))[0];
	const dayAfterSource = source?.detail.endDate ? addDays(source.detail.endDate, 1) : null;

	const [values, setValues] = useState<RoutineFormValues>(() => {
		if (state.mode === 'edit' && source) {
			return {
				name: source.detail.name,
				startDate: source.detail.startDate,
				endDate: source.detail.endDate ?? '',
			};
		}

		if (state.mode === 'duplicate' && source) {
			return {
				name: nextRoutineName(source.detail.name),
				startDate: dayAfterSource ?? today ?? '',
				endDate: '',
			};
		}

		return {
			name: latest ? nextRoutineName(latest.name) : '',
			startDate:
				(state.mode === 'create' ? state.startDate : undefined) ??
				(latest?.endDate ? addDays(latest.endDate, 1) : (today ?? '')),
			endDate: '',
		};
	});
	const [submitted, setSubmitted] = useState(false);
	const [saving, setSaving] = useState(false);
	const [saveError, setSaveError] = useState<string | null>(null);
	const validation = useMemo(() => validateRoutineForm(values), [values]);
	const errors = submitted ? validation.errors : {};
	const ignoreId = state.mode === 'edit' ? state.routineId : null;

	const overlap = validation.data
		? findOverlap(
				entries.map((entry) => entry.detail),
				validation.data.startDate,
				validation.data.endDate || null,
				ignoreId,
			)
		: null;
	const overlapMessage = overlap
		? text.overlap(
				overlap.name,
				t.calendar.period(
					formatDayMonth(overlap.startDate, locale),
					overlap.endDate ? formatDayMonth(overlap.endDate, locale) : null,
				),
			)
		: null;

	const gap =
		state.mode === 'edit' && source && validation.data
			? uncoveredDays(source.detail, {
					startDate: validation.data.startDate,
					endDate: validation.data.endDate || null,
				})
			: null;

	function update<K extends keyof RoutineFormValues>(key: K, value: RoutineFormValues[K]) {
		setValues((current) => ({ ...current, [key]: value }));
	}

	async function handleSubmit(event: React.FormEvent) {
		event.preventDefault();
		setSubmitted(true);
		setSaveError(null);

		if (!validation.data || overlap || saving) {
			return;
		}

		const input: RoutineInput = {
			name: validation.data.name,
			startDate: validation.data.startDate,
			endDate: validation.data.endDate || null,
		};
		setSaving(true);

		try {
			if (state.mode === 'create') {
				await createRoutine(input);
			} else if (state.mode === 'duplicate') {
				await duplicateRoutine(state.routineId, input);
			} else {
				await updateRoutine(state.routineId, input);
			}
			onSaved();
		} catch (caught) {
			setSaveError(
				caught instanceof ApiError && caught.code === 'routine_overlap'
					? caught.message
					: getErrorMessage(caught, text.saveFailed),
			);
		} finally {
			setSaving(false);
		}
	}

	const title =
		state.mode === 'create'
			? text.createTitle
			: state.mode === 'duplicate'
				? text.duplicateTitle(source?.detail.name ?? '')
				: text.editTitle(source?.detail.name ?? '');

	return (
		<form onSubmit={handleSubmit} noValidate className='flex flex-col gap-4'>
			<AlertDialogHeader>
				<AlertDialogTitle>{title}</AlertDialogTitle>
			</AlertDialogHeader>

			{saveError && (
				<Alert status='error' className='text-xs'>
					<AlertDescription>{saveError}</AlertDescription>
				</Alert>
			)}

			{state.mode !== 'edit' && (
				<div className='flex flex-col gap-1'>
					<label htmlFor='routine-name' className='font-head text-sm'>
						{text.name}
					</label>
					<Input
						id='routine-name'
						value={values.name}
						onChange={(event) => update('name', event.target.value)}
						aria-invalid={errors.name ? true : undefined}
						maxLength={100}
					/>
					{errors.name && <p className='text-destructive text-xs'>{text.errors[errors.name]}</p>}
				</div>
			)}

			<div className='grid grid-cols-2 gap-3'>
				<div className='flex flex-col gap-1'>
					<label htmlFor='routine-start' className='font-head text-sm'>
						{text.startDate}
					</label>
					<Input
						id='routine-start'
						type='date'
						value={values.startDate}
						onChange={(event) => update('startDate', event.target.value)}
						aria-invalid={errors.startDate ? true : undefined}
					/>
					{errors.startDate && (
						<p className='text-destructive text-xs'>{text.errors[errors.startDate]}</p>
					)}
				</div>
				<div className='flex flex-col gap-1'>
					<label htmlFor='routine-end' className='font-head text-sm'>
						{text.endDate}
					</label>
					<Input
						id='routine-end'
						type='date'
						value={values.endDate}
						disabled={values.endDate === ''}
						onChange={(event) => update('endDate', event.target.value)}
						aria-invalid={errors.endDate ? true : undefined}
					/>
					{errors.endDate && (
						<p className='text-destructive text-xs'>{text.errors[errors.endDate]}</p>
					)}
				</div>
			</div>

			<label className='flex items-center gap-2 text-sm'>
				<input
					type='checkbox'
					checked={values.endDate === ''}
					onChange={(event) =>
						update(
							'endDate',
							event.target.checked ? '' : addDays(values.startDate || (today ?? ''), 6),
						)
					}
					className='size-4 accent-primary'
				/>
				{text.openEnded}
			</label>

			{overlapMessage && (
				<p role='alert' className='text-destructive text-sm'>
					{overlapMessage}
				</p>
			)}

			{gap && (
				<p role='status' className='rounded border-2 border-supernova-500 px-2 py-1 text-sm'>
					{'count' in gap
						? text.gapDays(gap.count)
						: text.gapFrom(formatDayMonth(gap.from, locale))}
				</p>
			)}

			<div className='flex justify-end gap-2'>
				<AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
				<Button type='submit' disabled={saving}>
					{saving ? text.saving : text.save}
				</Button>
			</div>
		</form>
	);
}
