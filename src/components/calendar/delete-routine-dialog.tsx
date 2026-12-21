'use client';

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
import type { RoutineEntry } from '@/hooks/use-routine-board';
import { useTranslation } from '@/hooks/use-translation';
import { routineStatus } from '@/lib/routine-status';

export function DeleteRoutineDialog({
	entry,
	today,
	onClose,
	onConfirm,
	onEditValidity,
}: {
	entry: RoutineEntry | null;
	today: string | null;
	onClose: () => void;
	onConfirm: (entry: RoutineEntry) => void;
	onEditValidity: (entry: RoutineEntry) => void;
}) {
	const { t } = useTranslation();
	const text = t.calendar.routines.remove;
	const isCurrent = entry && today ? routineStatus(entry.detail, today) === 'Current' : false;

	return (
		<AlertDialog open={entry !== null} onOpenChange={(open) => !open && onClose()}>
			<AlertDialogContent size='sm'>
				{entry && (
					<>
						<AlertDialogHeader>
							<AlertDialogTitle>
								{isCurrent ? text.currentTitle : text.title(entry.detail.name)}
							</AlertDialogTitle>
							<AlertDialogDescription>
								{isCurrent
									? text.currentDescription
									: text.impact(entry.detail.items.length, entry.summary.occurrenceCount)}
							</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
							{isCurrent ? (
								<AlertDialogAction onClick={() => onEditValidity(entry)}>
									{text.editValidity}
								</AlertDialogAction>
							) : (
								<AlertDialogAction variant='destructive' onClick={() => onConfirm(entry)}>
									{text.confirm}
								</AlertDialogAction>
							)}
						</AlertDialogFooter>
					</>
				)}
			</AlertDialogContent>
		</AlertDialog>
	);
}
