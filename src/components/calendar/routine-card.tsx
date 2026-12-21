'use client';

import { PencilIcon, Trash2Icon } from 'lucide-react';
import Link from 'next/link';
import { Button, buttonVariants } from '@/components/ui/button';
import type { RoutineEntry } from '@/hooks/use-routine-board';
import { useTranslation } from '@/hooks/use-translation';
import { formatDayMonth } from '@/lib/calendar-dates';
import { type RoutineStatus, routineStatus } from '@/lib/routine-status';
import { cn } from '@/lib/utils';
import { describeDays } from '@/lib/weekday-format';

const badgeClasses: Record<RoutineStatus, string> = {
	Current: 'bg-primary text-primary-foreground',
	Scheduled: 'border-dashed',
	Ended: 'bg-muted text-muted-foreground',
};

export function RoutineCard({
	entry,
	today,
	selected,
	onSelect,
	onDuplicate,
	onEdit,
	onDelete,
}: {
	entry: RoutineEntry;
	today: string | null;
	selected: boolean;
	onSelect: () => void;
	onDuplicate: () => void;
	onEdit: () => void;
	onDelete: () => void;
}) {
	const { t, locale } = useTranslation();
	const text = t.calendar.routines;
	const { detail } = entry;
	const status = routineStatus(detail, today ?? detail.startDate);
	const days = [...new Set(detail.items.flatMap((item) => item.days))];

	return (
		<li>
			<article
				aria-label={detail.name}
				className={cn(
					'flex flex-col gap-3 rounded border-2 bg-card p-4 shadow-md',
					selected && 'outline-2 outline-primary',
				)}
			>
				<div className='flex items-start justify-between gap-3'>
					<button
						type='button'
						onClick={onSelect}
						aria-pressed={selected}
						className='min-w-0 text-left'
					>
						<h3 className='truncate font-head text-lg'>{detail.name}</h3>
						<p className='text-muted-foreground text-sm tabular-nums'>
							{t.calendar.period(
								formatDayMonth(detail.startDate, locale),
								detail.endDate ? formatDayMonth(detail.endDate, locale) : null,
							)}
						</p>
					</button>
					<span
						className={cn(
							'shrink-0 rounded border-2 px-2 py-0.5 font-head text-xs',
							badgeClasses[status],
						)}
					>
						{text.status[status]}
					</span>
				</div>

				<p className='text-sm'>
					{text.summary(
						detail.items.length,
						describeDays(days, {
							names: t.calendar.daysShort,
							everyDay: t.calendar.detail.everyDay,
							range: t.calendar.detail.daysRange,
						}),
					)}
				</p>

				<div className='flex flex-wrap gap-2'>
					<Link
						href={`/calendar?date=${detail.startDate}`}
						className={buttonVariants({ variant: 'outline', size: 'sm' })}
					>
						{text.viewWeek}
					</Link>
					<Button variant='outline' size='sm' onClick={onDuplicate}>
						{text.duplicate}
					</Button>
					{status !== 'Ended' && (
						<Button variant='outline' size='sm' onClick={onEdit}>
							<PencilIcon />
							{text.edit}
						</Button>
					)}
					<Button variant='ghost' size='sm' onClick={onDelete}>
						<Trash2Icon />
						{text.delete}
					</Button>
				</div>
			</article>
		</li>
	);
}
