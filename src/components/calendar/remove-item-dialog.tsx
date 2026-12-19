'use client';

import { useEffect, useState } from 'react';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useTranslation } from '@/hooks/use-translation';
import { formatDayMonth } from '@/lib/calendar-dates';
import { getErrorMessage } from '@/lib/error-message';
import { type ApplyScope, previewChange } from '@/services/schedule-edit-service';
import type { ScheduleItem } from '@/services/schedule-service';

export function RemoveItemDialog({
	open,
	onOpenChange,
	date,
	item,
	onConfirm,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	date: string;
	item: ScheduleItem;
	onConfirm: (scope: ApplyScope) => void;
}) {
	const { t, locale } = useTranslation();
	const text = t.calendar.form;
	const [scope, setScope] = useState<ApplyScope>(item.isOneOff ? 'OnlyThisDay' : 'FromThisDay');
	const [impact, setImpact] = useState<{ count: number } | { error: string } | null>(null);

	useEffect(() => {
		if (!open || scope === 'OnlyThisDay') {
			setImpact(null);
			return;
		}

		let cancelled = false;
		setImpact(null);
		previewChange({ action: 'Delete', date, item, scope })
			.then((preview) => !cancelled && setImpact({ count: preview.occurrencesDeleted }))
			.catch(
				(caught) => !cancelled && setImpact({ error: getErrorMessage(caught, text.previewFailed) }),
			);

		return () => {
			cancelled = true;
		};
	}, [open, scope, date, item, text.previewFailed]);

	const options: { value: ApplyScope; label: string }[] = [
		{ value: 'OnlyThisDay', label: text.scopeOnlyThisDay },
		{ value: 'FromThisDay', label: text.scopeFromThisDay },
		{ value: 'WholeRoutine', label: text.scopeWholeRoutine },
	];

	return (
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>{text.removeTitle}</AlertDialogTitle>
					<AlertDialogDescription>{text.removeDescription(item.name)}</AlertDialogDescription>
				</AlertDialogHeader>

				{!item.isOneOff && (
					<fieldset className='m-0 flex flex-col gap-1.5 border-0 p-0'>
						<legend className='sr-only'>{text.applyTo}</legend>
						{options.map((option) => (
							<label
								key={option.value}
								className='flex cursor-pointer items-center gap-2 rounded border-2 p-2 text-sm has-[:checked]:bg-accent'
							>
								<input
									type='radio'
									name='remove-scope'
									checked={scope === option.value}
									onChange={() => setScope(option.value)}
									className='accent-primary'
								/>
								{option.label}
							</label>
						))}
					</fieldset>
				)}

				<p role='status' className='text-muted-foreground text-sm'>
					{scope === 'OnlyThisDay'
						? text.removeOnlyThisDay(formatDayMonth(date, locale))
						: impact && 'count' in impact
							? text.removeImpact(impact.count)
							: impact && 'error' in impact
								? impact.error
								: text.previewLoading}
				</p>

				<AlertDialogFooter>
					<AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
					<AlertDialogAction variant='destructive' onClick={() => onConfirm(scope)}>
						{text.removeConfirm}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
