'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/use-translation';
import { getErrorMessage } from '@/lib/error-message';
import { getTree } from '@/services/notes-service';
import type { TaskSummary } from '@/services/schedule-service';
import { createTask, getTasks, type HubTask } from '@/services/tasks-service';
import { flattenNotes } from './note-link';

export function TaskPicker({
	onPick,
	onCancel,
}: {
	onPick: (task: TaskSummary | null) => void;
	onCancel: () => void;
}) {
	const { t } = useTranslation();
	const [tasks, setTasks] = useState<HubTask[] | null>(null);
	const [notes, setNotes] = useState<{ id: string; name: string }[]>([]);
	const [query, setQuery] = useState('');
	const [title, setTitle] = useState('');
	const [noteId, setNoteId] = useState('');
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		getTasks()
			.then(setTasks)
			.catch((caught) => setError(getErrorMessage(caught, t.calendar.detail.tasksFailed)));
		getTree()
			.then((tree) => setNotes(flattenNotes(tree)))
			.catch(() => setNotes([]));
	}, [t.calendar.detail.tasksFailed]);

	const filtered = (tasks ?? []).filter((task) =>
		task.title.toLowerCase().includes(query.trim().toLowerCase()),
	);

	async function handleCreate(event: React.FormEvent) {
		event.preventDefault();

		if (!title.trim()) {
			return;
		}

		try {
			const task = await createTask({ title: title.trim(), noteId: noteId || null });
			onPick(task);
		} catch (caught) {
			setError(getErrorMessage(caught, t.calendar.detail.taskFailed));
		}
	}

	return (
		<div className='flex flex-col gap-3 rounded border-2 bg-card p-3'>
			<Input
				value={query}
				onChange={(event) => setQuery(event.target.value)}
				placeholder={t.calendar.detail.searchTasks}
				aria-label={t.calendar.detail.searchTasks}
			/>

			{error && <p className='text-destructive text-xs'>{error}</p>}

			<ul className='flex max-h-44 flex-col overflow-y-auto'>
				<li>
					<button
						type='button'
						onClick={() => onPick(null)}
						className='w-full rounded px-2 py-1 text-left text-muted-foreground text-sm hover:bg-accent'
					>
						{t.calendar.detail.noTask}
					</button>
				</li>
				{tasks === null && !error && (
					<li className='px-2 py-1 text-muted-foreground text-sm'>
						{t.calendar.detail.tasksLoading}
					</li>
				)}
				{tasks && filtered.length === 0 && (
					<li className='px-2 py-1 text-muted-foreground text-sm'>
						{t.calendar.detail.noTasksFound}
					</li>
				)}
				{filtered.map((task) => (
					<li key={task.id}>
						<button
							type='button'
							onClick={() => onPick(task)}
							className='flex w-full items-center justify-between gap-2 rounded px-2 py-1 text-left text-sm hover:bg-accent'
						>
							<span className='truncate'>{task.title}</span>
							<span className='shrink-0 text-muted-foreground text-xs'>
								{t.calendar.status[task.status]}
							</span>
						</button>
					</li>
				))}
			</ul>

			<form onSubmit={handleCreate} className='flex flex-col gap-2 border-border border-t-2 pt-3'>
				<p className='font-head text-xs'>{t.calendar.detail.newTask}</p>
				<Input
					value={title}
					onChange={(event) => setTitle(event.target.value)}
					placeholder={t.calendar.detail.newTaskTitle}
					aria-label={t.calendar.detail.newTaskTitle}
					maxLength={200}
				/>
				<select
					value={noteId}
					onChange={(event) => setNoteId(event.target.value)}
					aria-label={t.calendar.detail.noteOptional}
					className='h-8 w-full rounded border-2 bg-input px-2 text-sm'
				>
					<option value=''>{t.calendar.detail.withoutNote}</option>
					{notes.map((note) => (
						<option key={note.id} value={note.id}>
							{note.name}
						</option>
					))}
				</select>
				<div className='flex justify-end gap-2'>
					<Button type='button' variant='ghost' size='sm' onClick={onCancel}>
						{t.common.cancel}
					</Button>
					<Button type='submit' size='sm' disabled={!title.trim()}>
						{t.calendar.detail.createAndUse}
					</Button>
				</div>
			</form>
		</div>
	);
}
