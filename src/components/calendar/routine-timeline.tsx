'use client';

import { useTranslation } from '@/hooks/use-translation';
import { addDays, diffInDays, formatDayMonth } from '@/lib/calendar-dates';
import { type RoutineStatus, routineStatus } from '@/lib/routine-status';
import { cn } from '@/lib/utils';
import type { RoutineRef } from '@/services/schedule-service';

const segmentClasses: Record<RoutineStatus, string> = {
	Current: 'bg-primary text-primary-foreground',
	Scheduled: 'border-dashed bg-card',
	Ended: 'bg-muted text-muted-foreground',
};

export function RoutineTimeline({
	routines,
	today,
	selectedId,
	onSelect,
}: {
	routines: RoutineRef[];
	today: string | null;
	selectedId: string | null;
	onSelect: (id: string) => void;
}) {
	const { t, locale } = useTranslation();

	if (routines.length === 0) {
		return null;
	}

	const reference = today ?? routines[0]?.startDate ?? '';
	const starts = routines.map((routine) => routine.startDate);
	const finiteEnds = routines.flatMap((routine) => (routine.endDate ? [routine.endDate] : []));
	const first = [...starts].sort()[0] ?? reference;
	const last = [...starts, ...finiteEnds, reference].sort().at(-1) ?? reference;
	const rangeStart = addDays(first, -3);
	const rangeEnd = addDays(last, 14);
	const total = diffInDays(rangeStart, rangeEnd) + 1;
	const percent = (days: number) => `${(days / total) * 100}%`;

	return (
		<section
			aria-label={t.calendar.routines.timeline}
			className='relative h-20 rounded border-2 bg-card shadow-md'
		>
			{routines.map((routine) => {
				const status = routineStatus(routine, reference);
				const start = diffInDays(rangeStart, routine.startDate);
				const end = routine.endDate
					? diffInDays(rangeStart, routine.endDate)
					: diffInDays(rangeStart, rangeEnd);

				return (
					<button
						key={routine.id}
						type='button'
						onClick={() => onSelect(routine.id)}
						aria-pressed={routine.id === selectedId}
						style={{ left: percent(start), width: percent(end - start + 1) }}
						className={cn(
							'absolute top-4 flex h-12 min-w-0 flex-col justify-center overflow-hidden rounded border-2 px-2 text-left text-xs',
							segmentClasses[status],
							routine.id === selectedId && 'outline-2 outline-primary outline-offset-2',
						)}
					>
						<span className='truncate font-head font-medium'>{routine.name}</span>
						<span className='truncate tabular-nums'>
							{formatDayMonth(routine.startDate, locale)}
							{' – '}
							{routine.endDate ? formatDayMonth(routine.endDate, locale) : '…'}
						</span>
					</button>
				);
			})}

			{today && (
				<div
					role='img'
					aria-label={t.calendar.today}
					data-testid='timeline-today'
					style={{ left: percent(diffInDays(rangeStart, today)) }}
					className='pointer-events-none absolute inset-y-0 flex flex-col items-center'
				>
					<span className='w-0.5 flex-1 bg-destructive' />
					<span className='rounded bg-destructive px-1 text-[10px] text-background'>
						{t.calendar.today}
					</span>
				</div>
			)}
		</section>
	);
}
