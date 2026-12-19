'use client';

import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
import { formatDayMonth, isoWeekNumber } from '@/lib/calendar-dates';
import type { RoutineRef } from '@/services/schedule-service';

export function WeekHeader({
	date,
	routine,
	onPrevious,
	onNext,
	onToday,
	startActions,
	endActions,
}: {
	date: string;
	routine: RoutineRef | null;
	onPrevious: () => void;
	onNext: () => void;
	onToday: () => void;
	startActions?: ReactNode;
	endActions?: ReactNode;
}) {
	const { t, locale } = useTranslation();

	return (
		<header className='flex flex-wrap items-center justify-between gap-3 border-border border-b-2 px-4 py-3'>
			<div className='flex flex-wrap items-center gap-3'>
				<h1 className='font-head text-xl'>{t.calendar.title}</h1>
				{routine ? (
					<p className='flex flex-wrap items-center gap-2 text-sm'>
						<span className='rounded border-2 bg-primary px-2 py-0.5 font-head text-primary-foreground text-xs'>
							{t.calendar.routineInEffect(routine.name)}
						</span>
						<span className='text-muted-foreground'>
							{t.calendar.period(
								formatDayMonth(routine.startDate, locale),
								routine.endDate ? formatDayMonth(routine.endDate, locale) : null,
							)}
							{' · '}
							{t.calendar.weekNumber(isoWeekNumber(date))}
						</span>
					</p>
				) : (
					<p className='text-muted-foreground text-sm'>
						{t.calendar.noRoutine} · {t.calendar.weekNumber(isoWeekNumber(date))}
					</p>
				)}
			</div>

			<div className='flex items-center gap-2'>
				{startActions}
				<Button
					variant='outline'
					size='icon-sm'
					onClick={onPrevious}
					aria-label={t.calendar.previousWeek}
				>
					<ChevronLeftIcon />
				</Button>
				<Button variant='outline' size='sm' onClick={onToday}>
					{t.calendar.today}
				</Button>
				<Button variant='outline' size='icon-sm' onClick={onNext} aria-label={t.calendar.nextWeek}>
					<ChevronRightIcon />
				</Button>
				{endActions}
			</div>
		</header>
	);
}
