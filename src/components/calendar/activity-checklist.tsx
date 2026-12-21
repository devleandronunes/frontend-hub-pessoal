'use client';

import { XIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import type { ScheduleActivity } from '@/services/schedule-service';

export function ActivityChecklist({
	title: heading,
	activities,
	canEdit,
	onToggle,
	onAdd,
	onRemove,
}: {
	title: string;
	activities: ScheduleActivity[];
	canEdit: boolean;
	onToggle: (activity: ScheduleActivity) => void;
	onAdd: (title: string) => void;
	onRemove: (activity: ScheduleActivity) => void;
}) {
	const { t } = useTranslation();
	const [title, setTitle] = useState('');
	const done = activities.filter((activity) => activity.isDone).length;

	function handleSubmit(event: React.FormEvent) {
		event.preventDefault();

		if (!title.trim()) {
			return;
		}

		onAdd(title.trim());
		setTitle('');
	}

	return (
		<section className='flex flex-col gap-2'>
			<div className='flex items-baseline justify-between'>
				<h3 className='font-head text-sm'>{heading}</h3>
				<span className='text-muted-foreground text-xs'>
					{t.calendar.detail.activitiesProgress(done, activities.length)}
				</span>
			</div>

			<ul className='flex flex-col gap-1'>
				{activities.map((activity) => (
					<li
						key={activity.id}
						className='flex items-center gap-2 rounded border-2 bg-card px-2 py-1'
					>
						<label className='flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-sm'>
							<input
								type='checkbox'
								checked={activity.isDone}
								onChange={() => onToggle(activity)}
								className='size-4 shrink-0 accent-primary'
							/>
							<span
								className={cn('truncate', activity.isDone && 'text-muted-foreground line-through')}
							>
								{activity.title}
							</span>
							{activity.isExtra && (
								<span className='shrink-0 text-muted-foreground text-xs'>
									{t.calendar.detail.onlyToday}
								</span>
							)}
						</label>
						{activity.isExtra && canEdit && (
							<button
								type='button'
								onClick={() => onRemove(activity)}
								aria-label={t.calendar.detail.removeActivity(activity.title)}
								className='rounded p-0.5 hover:bg-accent'
							>
								<XIcon className='size-3.5' />
							</button>
						)}
					</li>
				))}
			</ul>

			<form onSubmit={handleSubmit} className='flex gap-2'>
				<Input
					value={title}
					onChange={(event) => setTitle(event.target.value)}
					placeholder={t.calendar.detail.newActivityTitle}
					aria-label={t.calendar.detail.newActivityTitle}
					maxLength={120}
				/>
				<Button type='submit' size='sm' disabled={!title.trim()}>
					{t.calendar.detail.addActivity}
				</Button>
			</form>
		</section>
	);
}
