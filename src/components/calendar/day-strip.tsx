'use client';

import { useRef } from 'react';
import { useTranslation } from '@/hooks/use-translation';
import { parseIsoDate, weekdayName } from '@/lib/calendar-dates';
import { cn } from '@/lib/utils';
import type { ScheduleDay } from '@/services/schedule-service';

const SWIPE_DISTANCE = 50;

export function DayStrip({
	dates,
	days,
	selectedDate,
	today,
	onSelectDay,
	onPrevious,
	onNext,
}: {
	dates: string[];
	days: Map<string, ScheduleDay>;
	selectedDate: string;
	today: string | null;
	onSelectDay: (date: string) => void;
	onPrevious: () => void;
	onNext: () => void;
}) {
	const { t } = useTranslation();
	const startX = useRef<number | null>(null);

	function finishGesture(endX: number) {
		if (startX.current === null) {
			return;
		}

		const distance = endX - startX.current;
		startX.current = null;

		if (distance <= -SWIPE_DISTANCE) {
			onNext();
		} else if (distance >= SWIPE_DISTANCE) {
			onPrevious();
		}
	}

	return (
		<div className='flex items-center gap-1 border-border border-b-2 px-2 py-2'>
			<fieldset
				onPointerDown={(event) => {
					startX.current = event.clientX;
				}}
				onPointerUp={(event) => finishGesture(event.clientX)}
				onPointerCancel={() => {
					startX.current = null;
				}}
				className='m-0 grid min-w-0 flex-1 touch-pan-y grid-cols-7 gap-1 border-0 p-0'
			>
				<legend className='sr-only'>{t.calendar.compact.dayStrip}</legend>
				{dates.map((date) => {
					const weekday = weekdayName(date);
					const dayNumber = parseIsoDate(date).getDate();
					const hasItems = (days.get(date)?.items.length ?? 0) > 0;
					const isSelected = date === selectedDate;

					return (
						<button
							key={date}
							type='button'
							onClick={() => onSelectDay(date)}
							aria-pressed={isSelected}
							aria-current={date === today ? 'date' : undefined}
							aria-label={t.calendar.compact.dayLabel(
								t.calendar.days[weekday],
								dayNumber,
								hasItems,
							)}
							className={cn(
								'flex flex-col items-center gap-0.5 rounded border-2 py-1 text-xs',
								isSelected ? 'bg-primary text-primary-foreground' : 'hover:bg-accent',
							)}
						>
							<span className='uppercase'>{t.calendar.daysShort[weekday]}</span>
							<span className='font-head text-base'>{dayNumber}</span>
							<span
								aria-hidden='true'
								className={cn('size-1.5 rounded-full', hasItems ? 'bg-current' : 'bg-transparent')}
							/>
						</button>
					);
				})}
			</fieldset>
		</div>
	);
}
