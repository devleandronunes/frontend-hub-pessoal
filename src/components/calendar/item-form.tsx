'use client';

import { PlusIcon, XIcon } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { invalidateRoutines, useRoutine } from '@/hooks/use-routine';
import { invalidateSchedules } from '@/hooks/use-schedule';
import { useTranslation } from '@/hooks/use-translation';
import { ApiError } from '@/lib/api-client';
import { weekdayName } from '@/lib/calendar-dates';
import { getErrorMessage } from '@/lib/error-message';
import { type ItemFormErrors, type ItemFormValues, validateItemForm } from '@/lib/item-form-schema';
import { nextRoutineName } from '@/lib/routine-name';
import { cn } from '@/lib/utils';
import {
	type ApplyScope,
	createItem,
	type ItemInput,
	previewChange,
	updateItem,
} from '@/services/schedule-edit-service';
import type { ItemKind, ScheduleDay, ScheduleItem } from '@/services/schedule-service';
import { getTasks, type HubTask } from '@/services/tasks-service';
import { ApplyScopeField, type PreviewState } from './apply-scope';
import { WeekdayChips } from './weekday-chips';

export type ItemDraft = { startTime: string; endTime: string; name: string };

function isDraftValid(values: ItemFormValues) {
	return /^\d{2}:\d{2}$/.test(values.startTime) && values.endTime > values.startTime;
}

function toInput(values: ItemFormValues, isNew: boolean): ItemInput {
	const base: ItemInput = {
		name: values.name,
		startTime: values.startTime,
		endTime: values.endTime,
	};

	if (values.scope === 'OnlyThisDay') {
		return isNew
			? {
					...base,
					kind: values.kind,
					...(values.kind === 'Activities' ? { activities: values.activities } : {}),
					...(values.kind === 'Task' && values.taskId ? { taskId: values.taskId } : {}),
				}
			: base;
	}

	return {
		...base,
		days: values.days,
		kind: values.kind,
		...(values.kind === 'Activities' ? { activities: values.activities } : {}),
		...(isNew && values.kind === 'Task' && values.taskId ? { taskId: values.taskId } : {}),
		...(values.scope === 'FromThisDay' ? { newRoutineName: values.newRoutineName } : {}),
	};
}

export function ItemForm({
	mode,
	date,
	day,
	item,
	onSaved,
	onCancel,
	onDraftChange,
}: {
	mode: 'new' | 'edit';
	date: string;
	day: ScheduleDay | null;
	item?: ScheduleItem;
	onSaved: (item: ScheduleItem | null) => void;
	onCancel: () => void;
	onDraftChange?: (draft: ItemDraft | null) => void;
}) {
	const { t, locale } = useTranslation();
	const form = t.calendar.form;
	const routine = day?.routine ?? null;
	const isNew = mode === 'new';
	const isOneOff = item?.isOneOff ?? false;
	const routineDetail = useRoutine(routine && !isOneOff && !isNew ? routine.id : null);
	const routineItem = routineDetail?.items.find((candidate) => candidate.id === item?.itemId);
	const ready = isNew || isOneOff || routineItem !== undefined;

	if (!routine) {
		return (
			<div className='flex flex-col gap-3 p-4'>
				<h2 className='font-head text-lg'>{form.noRoutineTitle}</h2>
				<p className='text-muted-foreground text-sm'>{form.noRoutineDescription(date)}</p>
				<div className='flex gap-2'>
					<Link
						href={`/calendar/routines?date=${date}&new=1`}
						className={cn(buttonVariants({ size: 'sm' }))}
					>
						{form.createRoutine}
					</Link>
					<Button variant='ghost' size='sm' onClick={onCancel}>
						{t.common.cancel}
					</Button>
				</div>
			</div>
		);
	}

	if (!ready) {
		return <div className='p-4 text-muted-foreground text-sm'>{t.common.loading}...</div>;
	}

	const initial: ItemFormValues = {
		name: item?.name ?? '',
		startTime: item?.startTime ?? '09:00',
		endTime: item?.endTime ?? '10:00',
		days: routineItem?.days ?? [weekdayName(date)],
		kind: item?.kind ?? 'Task',
		activities: routineItem
			? [...routineItem.activities]
					.sort((a, b) => a.position - b.position)
					.map((activity) => activity.title)
			: [],
		scope: isOneOff ? 'OnlyThisDay' : isNew ? 'WholeRoutine' : 'FromThisDay',
		newRoutineName: nextRoutineName(routine.name),
		taskId: '',
	};

	return (
		<ItemFormBody
			key={`${mode}-${item ? item.itemId : 'new'}-${locale}`}
			mode={mode}
			date={date}
			routine={routine}
			item={item}
			initial={initial}
			onSaved={onSaved}
			onCancel={onCancel}
			onDraftChange={onDraftChange}
		/>
	);
}

function ItemFormBody({
	mode,
	date,
	routine,
	item,
	initial,
	onSaved,
	onCancel,
	onDraftChange,
}: {
	mode: 'new' | 'edit';
	date: string;
	routine: NonNullable<ScheduleDay['routine']>;
	item?: ScheduleItem;
	initial: ItemFormValues;
	onSaved: (item: ScheduleItem | null) => void;
	onCancel: () => void;
	onDraftChange?: (draft: ItemDraft | null) => void;
}) {
	const { t } = useTranslation();
	const text = t.calendar.form;
	const isNew = mode === 'new';
	const isOneOff = item?.isOneOff ?? false;
	const [values, setValues] = useState<ItemFormValues>(initial);
	const [submitted, setSubmitted] = useState(false);
	const [saving, setSaving] = useState(false);
	const [saveError, setSaveError] = useState<{ message: string; code?: string } | null>(null);
	const [preview, setPreview] = useState<PreviewState>({ status: 'idle' });
	const [tasks, setTasks] = useState<HubTask[]>([]);
	const nextActivityId = useRef(initial.activities.length);
	const [activityIds, setActivityIds] = useState(() => initial.activities.map((_, index) => index));
	const validation = useMemo(() => validateItemForm(values), [values]);
	const errors: ItemFormErrors = submitted ? validation.errors : {};
	const oneDayOnly = values.scope === 'OnlyThisDay';
	const lockedForOneDay = oneDayOnly && !isNew;
	const contentChanged =
		!isNew &&
		(values.kind !== initial.kind ||
			values.days.join() !== initial.days.join() ||
			values.activities.join('\n') !== initial.activities.join('\n'));
	const startsToday = routine.startDate === date;

	useEffect(() => {
		if (contentChanged && values.scope === 'OnlyThisDay') {
			setValues((current) => ({ ...current, scope: 'FromThisDay' }));
		}
	}, [contentChanged, values.scope]);

	function update<K extends keyof ItemFormValues>(key: K, value: ItemFormValues[K]) {
		setValues((current) => ({ ...current, [key]: value }));
	}

	function errorText(field: keyof ItemFormValues) {
		const code = errors[field];
		return code ? text.errors[code] : undefined;
	}

	useEffect(() => {
		if (!isNew) {
			return;
		}

		getTasks()
			.then(setTasks)
			.catch(() => setTasks([]));
	}, [isNew]);

	useEffect(() => {
		if (!onDraftChange) {
			return;
		}

		onDraftChange(
			isDraftValid(values)
				? { startTime: values.startTime, endTime: values.endTime, name: values.name }
				: null,
		);
	}, [values, onDraftChange]);

	useEffect(() => () => onDraftChange?.(null), [onDraftChange]);

	const previewKey =
		validation.data && values.scope === 'FromThisDay' && !startsToday
			? JSON.stringify(toInput(validation.data, isNew))
			: null;

	useEffect(() => {
		if (!previewKey) {
			setPreview({ status: 'idle' });
			return;
		}

		let cancelled = false;
		setPreview({ status: 'loading' });
		const timer = window.setTimeout(() => {
			const input = JSON.parse(previewKey) as ItemInput;
			const request = isNew
				? ({ action: 'Create', date, scope: 'FromThisDay', input } as const)
				: item
					? ({ action: 'Update', date, item, scope: 'FromThisDay', input } as const)
					: null;

			if (!request) {
				return;
			}

			previewChange(request)
				.then((result) => !cancelled && setPreview({ status: 'ready', preview: result }))
				.catch(
					(caught) =>
						!cancelled &&
						setPreview({ status: 'failed', message: getErrorMessage(caught, text.previewFailed) }),
				);
		}, 300);

		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [previewKey, isNew, date, item, text.previewFailed]);

	async function handleSubmit(event: React.FormEvent) {
		event.preventDefault();
		setSubmitted(true);
		setSaveError(null);

		if (!validation.data || saving) {
			return;
		}

		setSaving(true);

		try {
			const input = toInput(validation.data, isNew);
			const savedDay = isNew
				? await createItem(date, values.scope, input)
				: await updateItem(date, item as ScheduleItem, values.scope, input);
			invalidateSchedules();
			invalidateRoutines();
			onSaved(
				savedDay.items.find(
					(candidate) => candidate.name === input.name && candidate.startTime === input.startTime,
				) ?? null,
			);
		} catch (caught) {
			setSaveError({
				message: getErrorMessage(caught, text.saveFailed),
				code: caught instanceof ApiError ? caught.code : undefined,
			});
		} finally {
			setSaving(false);
		}
	}

	const scopeError = saveError?.code === 'no_active_routine' ? saveError.message : null;

	return (
		<form onSubmit={handleSubmit} noValidate className='flex flex-col gap-4 p-4'>
			<h2 className='font-head text-lg'>{isNew ? text.newTitle : text.editTitle}</h2>

			{saveError && !scopeError && (
				<Alert status='error' className='text-xs'>
					<AlertDescription>{saveError.message}</AlertDescription>
				</Alert>
			)}

			<div className='flex flex-col gap-1'>
				<label htmlFor='item-name' className='font-head text-sm'>
					{text.name}
				</label>
				<Input
					id='item-name'
					value={values.name}
					onChange={(event) => update('name', event.target.value)}
					aria-invalid={errors.name ? true : undefined}
					maxLength={140}
				/>
				{errorText('name') && <p className='text-destructive text-xs'>{errorText('name')}</p>}
			</div>

			<div className='grid grid-cols-2 gap-3'>
				<div className='flex flex-col gap-1'>
					<label htmlFor='item-start' className='font-head text-sm'>
						{text.start}
					</label>
					<Input
						id='item-start'
						type='time'
						value={values.startTime}
						onChange={(event) => update('startTime', event.target.value)}
						aria-invalid={errors.startTime ? true : undefined}
					/>
					{errorText('startTime') && (
						<p className='text-destructive text-xs'>{errorText('startTime')}</p>
					)}
				</div>
				<div className='flex flex-col gap-1'>
					<label htmlFor='item-end' className='font-head text-sm'>
						{text.end}
					</label>
					<Input
						id='item-end'
						type='time'
						value={values.endTime}
						onChange={(event) => update('endTime', event.target.value)}
						aria-invalid={errors.endTime ? true : undefined}
					/>
					{errorText('endTime') && (
						<p className='text-destructive text-xs'>{errorText('endTime')}</p>
					)}
				</div>
			</div>

			<WeekdayChips
				value={values.days}
				onChange={(days) => update('days', days)}
				disabled={oneDayOnly}
				error={errorText('days')}
			/>

			<fieldset className='m-0 flex min-w-0 flex-col gap-2 border-0 p-0'>
				<legend className='mb-1 font-head text-sm'>{text.content}</legend>
				<div className='flex gap-1'>
					{(['Task', 'Activities'] as ItemKind[]).map((kind) => (
						<button
							key={kind}
							type='button'
							disabled={lockedForOneDay}
							aria-pressed={values.kind === kind}
							onClick={() => update('kind', kind)}
							className={cn(
								'flex-1 rounded border-2 px-2 py-1 text-sm hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60',
								values.kind === kind && 'bg-accent font-medium outline-2 outline-primary',
							)}
						>
							{kind === 'Task' ? text.kindTask : text.kindActivities}
						</button>
					))}
				</div>

				{lockedForOneDay && <p className='text-muted-foreground text-xs'>{text.lockedForOneDay}</p>}

				{values.kind === 'Task' && !lockedForOneDay && (
					<>
						<p className='text-muted-foreground text-xs'>{text.taskHint}</p>
						{isNew && (
							<select
								value={values.taskId}
								onChange={(event) => update('taskId', event.target.value)}
								aria-label={text.firstTask}
								className='h-8 w-full rounded border-2 bg-input px-2 text-sm'
							>
								<option value=''>{text.noTask}</option>
								{tasks.map((task) => (
									<option key={task.id} value={task.id}>
										{task.title}
									</option>
								))}
							</select>
						)}
					</>
				)}

				{values.kind === 'Activities' && !lockedForOneDay && (
					<div className='flex flex-col gap-1.5'>
						<p className='font-head text-xs'>{text.templatesTitle}</p>
						{values.activities.map((activity, index) => (
							<div key={activityIds[index]} className='flex items-center gap-1'>
								<Input
									value={activity}
									onChange={(event) =>
										update(
											'activities',
											values.activities.map((current, position) =>
												position === index ? event.target.value : current,
											),
										)
									}
									aria-label={text.templateLabel(index + 1)}
									maxLength={140}
								/>
								<button
									type='button'
									onClick={() => {
										setActivityIds((current) =>
											current.filter((_, position) => position !== index),
										);
										update(
											'activities',
											values.activities.filter((_, position) => position !== index),
										);
									}}
									aria-label={text.removeTemplate(index + 1)}
									className='rounded p-1 hover:bg-accent'
								>
									<XIcon className='size-4' />
								</button>
							</div>
						))}
						{errorText('activities') && (
							<p className='text-destructive text-xs'>{errorText('activities')}</p>
						)}
						<Button
							type='button'
							variant='outline'
							size='sm'
							onClick={() => {
								setActivityIds((current) => [...current, nextActivityId.current++]);
								update('activities', [...values.activities, '']);
							}}
						>
							<PlusIcon />
							{text.addTemplate}
						</Button>
					</div>
				)}
			</fieldset>

			<ApplyScopeField
				date={date}
				routine={routine}
				scope={values.scope}
				onScopeChange={(scope: ApplyScope) => update('scope', scope)}
				onlyThisDayBlocked={contentChanged}
				newRoutineName={values.newRoutineName}
				onNewRoutineNameChange={(name) => update('newRoutineName', name)}
				newRoutineNameError={errorText('newRoutineName')}
				preview={preview}
				locked={isOneOff}
				error={scopeError}
			/>

			<div className='flex justify-end gap-2'>
				<Button type='button' variant='ghost' onClick={onCancel}>
					{t.common.cancel}
				</Button>
				<Button type='submit' disabled={saving || preview.status === 'failed'}>
					{saving ? text.saving : text.save}
				</Button>
			</div>
		</form>
	);
}
