'use client';

import { useTranslation } from '@/hooks/use-translation';
import { nowMinutes, parseIsoDate, weekdayName } from '@/lib/calendar-dates';
import {
	blockGeometry,
	gridHeight,
	hourMarks,
	isOutsideWindow,
	placeItems,
	WINDOW_END_MINUTES,
	WINDOW_START_MINUTES,
} from '@/lib/calendar-layout';
import { cn } from '@/lib/utils';
import { itemKey, type ScheduleDay } from '@/services/schedule-service';
import { ScheduleBlock } from './schedule-block';

export const HOUR_HEIGHT = 54;
export const TABLET_HOUR_HEIGHT = 44;

export function WeekGrid({
	dates,
	days,
	selectedDate,
	selectedKey,
	today,
	now,
	onSelectDay,
	onSelectItem,
	ghost,
	hourHeight = HOUR_HEIGHT,
	compact = false,
}: {
	dates: string[];
	days: Map<string, ScheduleDay>;
	selectedDate: string;
	selectedKey: string | null;
	today: string | null;
	now: Date | null;
	onSelectDay: (date: string) => void;
	onSelectItem: (date: string, key: string) => void;
	ghost?: { date: string; startTime: string; endTime: string; name: string } | null;
	hourHeight?: number;
	compact?: boolean;
}) {
	const { t } = useTranslation();
	const rowHeight = hourHeight;
	const height = gridHeight(rowHeight);
	const minutesNow = now ? nowMinutes(now) : null;

	return (
		<section
			aria-label={t.calendar.weekGrid}
			className={cn(
				'overflow-hidden rounded border-2 bg-card shadow-md',
				!compact && 'min-w-[720px]',
			)}
		>
			<div className='grid grid-cols-[3rem_repeat(7,minmax(0,1fr))] border-border border-b-2'>
				<div />
				{dates.map((date) => {
					const day = days.get(date);
					const outside = day ? day.items.filter(isOutsideWindow).length : 0;
					const isToday = date === today;
					const isSelected = date === selectedDate;

					return (
						<button
							key={date}
							type='button'
							onClick={() => onSelectDay(date)}
							aria-pressed={isSelected}
							aria-current={isToday ? 'date' : undefined}
							className={cn(
								'flex flex-col items-center gap-0.5 border-border border-l-2 px-1 py-2 text-xs hover:bg-accent',
								isSelected && 'bg-accent',
							)}
						>
							<span className='text-muted-foreground uppercase'>
								{t.calendar.daysShort[weekdayName(date)]}
							</span>
							<span
								className={cn(
									'rounded px-1.5 font-head text-base',
									isToday && 'bg-primary text-primary-foreground',
								)}
							>
								{parseIsoDate(date).getDate()}
							</span>
							{outside > 0 && (
								<span className='text-[10px] text-muted-foreground'>
									{t.calendar.outsideWindow(outside)}
								</span>
							)}
						</button>
					);
				})}
			</div>

			<div className='grid grid-cols-[3rem_repeat(7,minmax(0,1fr))]' style={{ height }}>
				<div className='relative'>
					{hourMarks().map((hour) => (
						<span
							key={hour}
							className='absolute right-1 -translate-y-1/2 text-[10px] text-muted-foreground tabular-nums'
							style={{ top: (hour - WINDOW_START_MINUTES / 60) * rowHeight }}
						>
							{String(hour).padStart(2, '0')}:00
						</span>
					))}
				</div>

				{dates.map((date) => {
					const day = days.get(date);
					const isToday = date === today;

					return (
						<div
							key={date}
							data-testid={`day-column-${date}`}
							className={cn(
								'relative border-border border-l-2',
								date === selectedDate && 'bg-accent/40',
							)}
						>
							{hourMarks().map((hour) => (
								<div
									key={hour}
									className='absolute inset-x-0 border-muted border-t'
									style={{ top: (hour - WINDOW_START_MINUTES / 60) * rowHeight }}
								/>
							))}

							{day &&
								placeItems(day.items).map((placed) => {
									const { top, height: blockHeight } = blockGeometry(placed.item, rowHeight);
									const key = itemKey(placed.item);

									return (
										<ScheduleBlock
											key={key}
											placed={placed}
											top={top}
											height={blockHeight}
											selected={date === selectedDate && key === selectedKey}
											onSelect={() => onSelectItem(date, key)}
										/>
									);
								})}

							{ghost && ghost.date === date && (
								<GhostBlock
									startTime={ghost.startTime}
									endTime={ghost.endTime}
									name={ghost.name}
									hourHeight={rowHeight}
								/>
							)}

							{isToday &&
								minutesNow !== null &&
								minutesNow >= WINDOW_START_MINUTES &&
								minutesNow <= WINDOW_END_MINUTES && (
									<div
										role='img'
										aria-label={t.calendar.now}
										data-testid='now-line'
										className='pointer-events-none absolute inset-x-0 z-20 flex items-center'
										style={{
											top: ((minutesNow - WINDOW_START_MINUTES) / 60) * rowHeight,
										}}
									>
										<span className='-ml-1 size-2 rounded-full bg-destructive' />
										<span className='h-0.5 flex-1 bg-destructive' />
									</div>
								)}
						</div>
					);
				})}
			</div>
		</section>
	);
}

function GhostBlock({
	startTime,
	endTime,
	name,
	hourHeight,
}: {
	startTime: string;
	endTime: string;
	name: string;
	hourHeight: number;
}) {
	const { top, height } = blockGeometry({ startTime, endTime }, hourHeight);

	return (
		<div
			data-testid='ghost-block'
			style={{ top, height }}
			className='pointer-events-none absolute inset-x-0.5 z-10 overflow-hidden rounded border-2 border-primary border-dashed bg-primary/10 px-1.5 py-1 text-xs'
		>
			<span className='block truncate font-head'>{name}</span>
			<span className='block truncate text-[10px] tabular-nums'>
				{startTime} – {endTime}
			</span>
		</div>
	);
}
