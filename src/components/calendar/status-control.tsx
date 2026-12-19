'use client';

import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import type { WorkStatus } from '@/services/schedule-service';
import { statusDotClasses } from './status-style';

const STATUSES: WorkStatus[] = ['Todo', 'InProgress', 'Done'];

export function StatusControl({
	label,
	value,
	onChange,
}: {
	label: string;
	value: WorkStatus;
	onChange: (status: WorkStatus) => void;
}) {
	const { t } = useTranslation();

	return (
		<fieldset className='m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0'>
			<legend className='mb-1.5 font-head text-muted-foreground text-xs'>{label}</legend>
			<div className='flex gap-1'>
				{STATUSES.map((status) => (
					<button
						key={status}
						type='button'
						aria-pressed={value === status}
						onClick={() => onChange(status)}
						className={cn(
							'flex flex-1 items-center justify-center gap-1.5 rounded border-2 px-1.5 py-1 text-xs hover:bg-accent',
							value === status && 'bg-accent font-medium outline-2 outline-primary',
						)}
					>
						<span
							className={cn('size-2 shrink-0 rounded-full', statusDotClasses[status])}
							aria-hidden='true'
						/>
						{t.calendar.status[status]}
					</button>
				))}
			</div>
		</fieldset>
	);
}
