'use client';

import type { RoutineEntry } from '@/hooks/use-routine-board';
import { useTranslation } from '@/hooks/use-translation';
import { compareRoutines, type RoutineChange } from '@/lib/routine-changes';
import { describeDays } from '@/lib/weekday-format';
import type { RoutineItem } from '@/services/routines-service';

const symbols = { changed: '~', added: '+', removed: '−' } as const;

export function RoutineChanges({
	current,
	previous,
}: {
	current: RoutineEntry;
	previous: RoutineEntry | null;
}) {
	const { t } = useTranslation();
	const text = t.calendar.routines;

	function describe(item: RoutineItem) {
		const days = describeDays(item.days, {
			names: t.calendar.daysShort,
			everyDay: t.calendar.detail.everyDay,
			range: t.calendar.detail.daysRange,
		});
		return `${item.startTime}–${item.endTime} ${days}`;
	}

	function line(change: RoutineChange) {
		if (change.type === 'changed') {
			return text.changedItem(change.after.name, describe(change.before), describe(change.after));
		}

		return change.type === 'added'
			? text.addedItem(change.item.name, describe(change.item))
			: text.removedItem(change.item.name);
	}

	const changes = previous ? compareRoutines(previous.detail, current.detail) : [];

	return (
		<section
			aria-label={
				previous ? text.changesTitle(current.detail.name, previous.detail.name) : text.title
			}
			className='flex flex-col gap-3 rounded border-2 bg-card p-4 shadow-md'
		>
			<h2 className='font-head text-base'>
				{previous
					? text.changesTitle(current.detail.name, previous.detail.name)
					: current.detail.name}
			</h2>

			{!previous && <p className='text-muted-foreground text-sm'>{text.noPrevious}</p>}
			{previous && changes.length === 0 && (
				<p className='text-muted-foreground text-sm'>{text.noChanges}</p>
			)}

			<ul className='flex flex-col gap-1.5'>
				{changes.map((change) => {
					const key = change.type === 'changed' ? change.after.id : change.item.id;

					return (
						<li key={`${change.type}-${key}`} className='flex items-start gap-2 text-sm'>
							<span
								role='img'
								aria-label={text.changeLabels[change.type]}
								className='w-4 shrink-0 text-center font-head'
							>
								{symbols[change.type]}
							</span>
							<span>{line(change)}</span>
						</li>
					);
				})}
			</ul>
		</section>
	);
}
