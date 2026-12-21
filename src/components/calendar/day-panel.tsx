'use client';

import { CalendarOffIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from '@/components/ui/empty';
import { useTranslation } from '@/hooks/use-translation';
import { formatDayMonth, weekdayName } from '@/lib/calendar-dates';
import { cn } from '@/lib/utils';
import { itemKey, type ScheduleDay } from '@/services/schedule-service';
import { itemSubtitle } from './schedule-block';
import { statusDotClasses } from './status-style';

export function DayPanel({
	date,
	day,
	selectedKey,
	onSelectItem,
	onAddItem,
	detail,
}: {
	date: string;
	day: ScheduleDay | null;
	selectedKey: string | null;
	onSelectItem: (key: string) => void;
	onAddItem?: () => void;
	detail?: ReactNode;
}) {
	const { t, locale } = useTranslation();
	const items = day?.items ?? [];

	return (
		<div className='flex flex-col gap-4 p-4'>
			<div>
				<h2 className='font-head text-lg'>
					{t.calendar.panel.dayTitle(
						t.calendar.days[weekdayName(date)],
						formatDayMonth(date, locale),
					)}
				</h2>
				<p className='text-muted-foreground text-sm'>{t.calendar.panel.itemsCount(items.length)}</p>
			</div>

			{items.length === 0 ? (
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
					{onAddItem && <Button onClick={onAddItem}>{t.calendar.panel.addItem}</Button>}
				</Empty>
			) : (
				<ul className='flex flex-col gap-2'>
					{items.map((item) => {
						const key = itemKey(item);
						const subtitle = itemSubtitle(item, t.calendar.activitiesCount);

						return (
							<li key={key}>
								<button
									type='button'
									onClick={() => onSelectItem(key)}
									aria-pressed={key === selectedKey}
									className={cn(
										'flex w-full items-start gap-3 rounded border-2 bg-card p-2 text-left text-sm hover:bg-accent',
										key === selectedKey && 'outline-2 outline-primary',
									)}
								>
									<span className='flex flex-col text-muted-foreground text-xs tabular-nums'>
										<span>{item.startTime}</span>
										<span>{item.endTime}</span>
									</span>
									<span className='min-w-0 flex-1'>
										<span className='block truncate font-head font-medium'>{item.name}</span>
										{subtitle && (
											<span className='block truncate text-muted-foreground text-xs'>
												{subtitle}
											</span>
										)}
									</span>
									<span className='flex shrink-0 items-center gap-1.5 text-xs'>
										<span
											className={cn('size-2 rounded-full', statusDotClasses[item.status])}
											aria-hidden='true'
										/>
										{t.calendar.status[item.status]}
									</span>
								</button>
							</li>
						);
					})}
				</ul>
			)}

			{items.length > 0 &&
				(detail ??
					(selectedKey ? null : (
						<p className='text-muted-foreground text-sm'>{t.calendar.panel.selectItem}</p>
					)))}
		</div>
	);
}
