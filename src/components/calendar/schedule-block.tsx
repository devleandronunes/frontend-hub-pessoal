'use client';

import { useTranslation } from '@/hooks/use-translation';
import type { PlacedItem } from '@/lib/calendar-layout';
import { cn } from '@/lib/utils';
import type { ScheduleItem } from '@/services/schedule-service';
import { statusBlockClasses } from './status-style';

export function itemSubtitle(item: ScheduleItem, activitiesLabel: (count: number) => string) {
	if (item.kind === 'Activities') {
		return activitiesLabel(item.activities.length);
	}

	const parts = [
		item.task?.title,
		item.activities.length > 0 && activitiesLabel(item.activities.length),
	];

	return parts.filter(Boolean).join(' · ') || null;
}

export function ScheduleBlock({
	placed,
	top,
	height,
	selected,
	onSelect,
}: {
	placed: PlacedItem;
	top: number;
	height: number;
	selected: boolean;
	onSelect: () => void;
}) {
	const { t } = useTranslation();
	const { item, lane, lanes } = placed;
	const subtitle = itemSubtitle(item, t.calendar.activitiesCount);

	return (
		<button
			type='button'
			onClick={onSelect}
			aria-pressed={selected}
			aria-label={t.calendar.blockLabel(item.name, item.startTime, item.endTime)}
			data-status={item.status}
			style={{
				top,
				height,
				left: `calc(${(lane / lanes) * 100}% + 2px)`,
				width: `calc(${100 / lanes}% - 4px)`,
			}}
			className={cn(
				'absolute flex flex-col overflow-hidden rounded border-2 px-1.5 py-1 text-left text-xs leading-tight transition-shadow',
				statusBlockClasses[item.status],
				selected && 'z-10 shadow-md outline-2 outline-primary',
			)}
		>
			<span className='flex items-center gap-1'>
				<span className='truncate font-head font-medium'>{item.name}</span>
				{(item.isOverridden || item.isOneOff) && (
					<span
						role='img'
						aria-label={item.isOneOff ? t.calendar.oneOff : t.calendar.overriddenToday}
						className='size-1.5 shrink-0 rounded-full bg-supernova-500'
					/>
				)}
			</span>
			<span className='truncate text-[10px] tabular-nums'>
				{item.startTime} – {item.endTime}
			</span>
			{subtitle && height >= 48 && <span className='mt-0.5 truncate'>{subtitle}</span>}
		</button>
	);
}
