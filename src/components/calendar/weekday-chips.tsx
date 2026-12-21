'use client';

import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import { WEEKDAY_NAMES, type WeekdayName } from '@/services/schedule-service';

export function WeekdayChips({
	value,
	onChange,
	disabled = false,
	error,
}: {
	value: WeekdayName[];
	onChange: (days: WeekdayName[]) => void;
	disabled?: boolean;
	error?: string;
}) {
	const { t } = useTranslation();

	function toggle(day: WeekdayName) {
		onChange(value.includes(day) ? value.filter((current) => current !== day) : [...value, day]);
	}

	return (
		<fieldset className='m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0'>
			<legend className='mb-1.5 font-head text-sm'>{t.calendar.form.days}</legend>
			<div className='flex flex-wrap gap-1'>
				{WEEKDAY_NAMES.map((day) => (
					<button
						key={day}
						type='button'
						disabled={disabled}
						aria-pressed={value.includes(day)}
						aria-label={t.calendar.days[day]}
						onClick={() => toggle(day)}
						className={cn(
							'rounded border-2 px-2 py-1 text-xs uppercase hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60',
							value.includes(day) &&
								'border-border bg-primary font-medium text-primary-foreground hover:bg-primary-hover',
						)}
					>
						{t.calendar.daysShort[day]}
					</button>
				))}
			</div>
			{error && <p className='text-destructive text-xs'>{error}</p>}
		</fieldset>
	);
}
