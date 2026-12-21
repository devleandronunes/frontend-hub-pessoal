'use client';

import { PencilIcon, Trash2Icon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { Alert, AlertAction, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useOccurrenceActions } from '@/hooks/use-occurrence-actions';
import { useRoutine } from '@/hooks/use-routine';
import { useTranslation } from '@/hooks/use-translation';
import { describeDays } from '@/lib/weekday-format';
import type { ScheduleItem } from '@/services/schedule-service';
import { ActivityChecklist } from './activity-checklist';
import { NoteLink } from './note-link';
import { RemoveItemDialog } from './remove-item-dialog';
import { StatusControl } from './status-control';
import { TaskPicker } from './task-picker';

export function OccurrenceDetail({
	date,
	item,
	routineId,
	onEdit,
	onRemoved,
}: {
	date: string;
	item: ScheduleItem;
	routineId: string | null;
	onEdit: () => void;
	onRemoved: () => void;
}) {
	const { t } = useTranslation();
	const actions = useOccurrenceActions(date, item);
	const [picking, setPicking] = useState(false);
	const [removing, setRemoving] = useState(false);
	const routine = useRoutine(item.isOneOff ? null : routineId);
	const routineItem = routine?.items.find((candidate) => candidate.id === item.itemId);
	const daysLabel = routineItem
		? describeDays(routineItem.days, {
				names: t.calendar.daysShort,
				everyDay: t.calendar.detail.everyDay,
				range: t.calendar.detail.daysRange,
			})
		: null;
	const onlyToday = item.isOneOff || item.isOverridden;

	return (
		<section aria-label={item.name} className='flex flex-col gap-4 border-border border-t-2 pt-4'>
			<div className='flex flex-col gap-2'>
				<div className='flex items-start justify-between gap-2'>
					<h3 className='font-head text-base'>{item.name}</h3>
					<div className='flex shrink-0 gap-1'>
						<Button variant='outline' size='xs' onClick={onEdit}>
							<PencilIcon />
							{t.calendar.form.edit}
						</Button>
						<Button variant='outline' size='xs' onClick={() => setRemoving(true)}>
							<Trash2Icon />
							{t.calendar.form.remove}
						</Button>
					</div>
				</div>
				<p className='text-muted-foreground text-xs tabular-nums'>
					{item.startTime} – {item.endTime}
				</p>
				<div className='flex flex-wrap gap-1.5 text-xs'>
					{daysLabel && !item.isOneOff && (
						<span className='rounded border-2 bg-muted px-1.5 py-0.5'>{daysLabel}</span>
					)}
					{onlyToday && (
						<span className='rounded border-2 border-supernova-500 px-1.5 py-0.5'>
							{t.calendar.detail.onlyToday}
						</span>
					)}
				</div>
			</div>

			{actions.error && (
				<Alert status='error' className='text-xs'>
					<AlertDescription>{actions.error}</AlertDescription>
					<AlertAction>
						<button type='button' aria-label={t.common.dismiss} onClick={actions.clearError}>
							<XIcon className='size-3.5' />
						</button>
					</AlertAction>
				</Alert>
			)}

			{item.kind === 'Task' ? (
				picking ? (
					<TaskPicker
						onPick={(task) => {
							setPicking(false);
							actions.chooseTask(task);
						}}
						onCancel={() => setPicking(false)}
					/>
				) : item.task ? (
					<div className='flex flex-col gap-3 rounded border-2 bg-card p-3 shadow-sm'>
						<div className='flex items-start justify-between gap-2'>
							<div className='min-w-0'>
								<p className='text-muted-foreground text-xs'>{t.calendar.detail.taskLabel}</p>
								<p className='font-head'>{item.task.title}</p>
							</div>
							<Button variant='ghost' size='xs' onClick={() => setPicking(true)}>
								{t.calendar.detail.change} ›
							</Button>
						</div>
						<NoteLink noteId={item.task.noteId} onLink={actions.linkNote} />
						<StatusControl
							label={t.calendar.detail.taskStatus}
							value={item.task.status}
							onChange={actions.changeTaskStatus}
						/>
					</div>
				) : (
					<div className='flex flex-col gap-2 rounded border-2 bg-card p-3 shadow-sm'>
						<p className='text-muted-foreground text-xs'>{t.calendar.detail.taskLabel}</p>
						{item.suggestedTask && (
							<div className='flex items-center justify-between gap-2 rounded border-2 border-supernova-500 px-2 py-1.5 text-sm'>
								<span className='min-w-0 truncate'>
									{t.calendar.detail.suggestion(item.suggestedTask.title)}
								</span>
								<Button
									size='xs'
									onClick={() => item.suggestedTask && actions.chooseTask(item.suggestedTask)}
								>
									{t.calendar.detail.use}
								</Button>
							</div>
						)}
						<Button variant='outline' size='sm' onClick={() => setPicking(true)}>
							{t.calendar.detail.chooseTask}
						</Button>
					</div>
				)
			) : null}

			<ActivityChecklist
				title={
					item.kind === 'Task' ? t.calendar.detail.dayActivities : t.calendar.detail.activities
				}
				activities={item.activities}
				canEdit={item.occurrenceId !== null}
				onToggle={actions.toggleActivity}
				onAdd={actions.createActivity}
				onRemove={actions.deleteActivity}
			/>

			<StatusControl
				label={t.calendar.detail.occurrenceStatus}
				value={item.status}
				onChange={actions.changeStatus}
			/>

			<RemoveItemDialog
				open={removing}
				onOpenChange={setRemoving}
				date={date}
				item={item}
				onConfirm={(scope) => actions.removeItem(scope, onRemoved)}
			/>
		</section>
	);
}
