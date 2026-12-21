'use client';

import { CalendarOffIcon } from 'lucide-react';
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from '@/components/ui/empty';
import { useTranslation } from '@/hooks/use-translation';
import { nowMinutes } from '@/lib/calendar-dates';
import {
	blockGeometry,
	gridHeight,
	hourMarks,
	placeItems,
	WINDOW_END_MINUTES,
	WINDOW_START_MINUTES,
} from '@/lib/calendar-layout';
import { itemKey, type ScheduleDay } from '@/services/schedule-service';
import { ScheduleBlock } from './schedule-block';

export const MOBILE_HOUR_HEIGHT = 48;

export function DayTimeline({
	day,
	isToday,
	now,
	selectedKey,
	onSelectItem,
}: {
	day: ScheduleDay | null;
	isToday: boolean;
	now: Date | null;
	selectedKey: string | null;
	onSelectItem: (key: string) => void;
}) {
	const { t } = useTranslation();
	const items = day?.items ?? [];
	const minutesNow = now ? nowMinutes(now) : null;

	if (items.length === 0) {
		return (
			<Empty>
				<EmptyHeader>
					<EmptyMedia variant='icon'>
						<CalendarOffIcon />
					</EmptyMedia>
					<EmptyTitle>{t.calendar.panel.freeDay}</EmptyTitle>
					<EmptyDescription>
						{day?.routine
							? t.calendar.panel.freeDayDescription
							: t.calendar.panel.noRoutineDescription}
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);
	}

	return (
		<section
			aria-label={t.calendar.compact.dayTimeline}
			className='grid grid-cols-[2.5rem_minmax(0,1fr)] rounded border-2 bg-card shadow-md'
			style={{ height: gridHeight(MOBILE_HOUR_HEIGHT) }}
		>
			<div className='relative'>
				{hourMarks().map((hour) => (
					<span
						key={hour}
						className='absolute right-1 -translate-y-1/2 text-[10px] text-muted-foreground tabular-nums'
						style={{ top: (hour - WINDOW_START_MINUTES / 60) * MOBILE_HOUR_HEIGHT }}
					>
						{String(hour).padStart(2, '0')}:00
					</span>
				))}
			</div>

			<div className='relative border-border border-l-2'>
				{hourMarks().map((hour) => (
					<div
						key={hour}
						className='absolute inset-x-0 border-muted border-t'
						style={{ top: (hour - WINDOW_START_MINUTES / 60) * MOBILE_HOUR_HEIGHT }}
					/>
				))}

				{placeItems(items).map((placed) => {
					const { top, height } = blockGeometry(placed.item, MOBILE_HOUR_HEIGHT);
					const key = itemKey(placed.item);

					return (
						<ScheduleBlock
							key={key}
							placed={placed}
							top={top}
							height={height}
							selected={key === selectedKey}
							onSelect={() => onSelectItem(key)}
						/>
					);
				})}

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
								top: ((minutesNow - WINDOW_START_MINUTES) / 60) * MOBILE_HOUR_HEIGHT,
							}}
						>
							<span className='-ml-1 size-2 rounded-full bg-destructive' />
							<span className='h-0.5 flex-1 bg-destructive' />
						</div>
					)}
			</div>
		</section>
	);
}
