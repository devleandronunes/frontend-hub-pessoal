'use client';

import { ArrowLeftIcon, CalendarRangeIcon, PlusIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from '@/components/ui/empty';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useNow } from '@/hooks/use-now';
import { useRoutineBoard } from '@/hooks/use-routine-board';
import { useTranslation } from '@/hooks/use-translation';
import { isIsoDate, toIsoDate } from '@/lib/calendar-dates';
import { getErrorMessage } from '@/lib/error-message';
import { previousRoutine, routineStatus, sortRecentFirst } from '@/lib/routine-status';
import { deleteRoutine } from '@/services/routines-service';
import { DeleteRoutineDialog } from './delete-routine-dialog';
import { DesktopOnlyNotice } from './desktop-only-notice';
import { RoutineCard } from './routine-card';
import { RoutineChanges } from './routine-changes';
import { RoutineDialog, type RoutineDialogState } from './routine-dialog';
import { RoutineTimeline } from './routine-timeline';
import { ScheduleError } from './schedule-error';
import { WeekSkeleton } from './week-skeleton';

export function RoutinesView() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { t } = useTranslation();
	const text = t.calendar.routines;
	const breakpoint = useBreakpoint();
	const now = useNow();
	const today = now ? toIsoDate(now) : null;
	const dateParam = searchParams.get('date');
	const returnDate = isIsoDate(dateParam) ? dateParam : null;
	const { entries, error, reload } = useRoutineBoard();
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [dialog, setDialog] = useState<RoutineDialogState | null>(null);
	const [deleting, setDeleting] = useState<string | null>(null);
	const [actionError, setActionError] = useState<string | null>(null);
	const openedFromLink = useRef(false);

	useEffect(() => {
		if (searchParams.get('new') === '1' && entries && !openedFromLink.current) {
			openedFromLink.current = true;
			setDialog({ mode: 'create', startDate: returnDate ?? undefined });
			router.replace(returnDate ? `/calendar/routines?date=${returnDate}` : '/calendar/routines');
		}
	}, [searchParams, entries, router, returnDate]);

	const sorted = entries
		? sortRecentFirst(entries.map((entry) => entry.detail)).flatMap((detail) => {
				const entry = entries.find((candidate) => candidate.summary.id === detail.id);
				return entry ? [entry] : [];
			})
		: [];
	const current = today
		? sorted.find((entry) => routineStatus(entry.detail, today) === 'Current')
		: undefined;
	const selected =
		sorted.find((entry) => entry.summary.id === selectedId) ?? current ?? sorted[0] ?? null;
	const previousDetail = selected
		? previousRoutine(
				sorted.map((entry) => entry.detail),
				selected.detail,
			)
		: null;
	const previous = sorted.find((entry) => entry.summary.id === previousDetail?.id) ?? null;
	const deletingEntry = sorted.find((entry) => entry.summary.id === deleting) ?? null;
	const dialogEntries = entries ?? [];

	async function handleDelete(id: string) {
		setDeleting(null);
		setActionError(null);

		try {
			await deleteRoutine(id);
			reload();
		} catch (caught) {
			setActionError(getErrorMessage(caught, text.remove.failed));
		}
	}

	if (breakpoint === 'mobile') {
		return (
			<DesktopOnlyNotice backHref={returnDate ? `/calendar?date=${returnDate}` : '/calendar'} />
		);
	}

	return (
		<div className='flex min-h-screen flex-col'>
			<header className='flex flex-wrap items-center justify-between gap-3 border-border border-b-2 px-4 py-3'>
				<div className='flex items-center gap-3'>
					<Link
						href={returnDate ? `/calendar?date=${returnDate}` : '/calendar'}
						className={buttonVariants({ variant: 'ghost', size: 'sm' })}
					>
						<ArrowLeftIcon />
						{text.backToWeek}
					</Link>
					<h1 className='font-head text-xl'>{text.title}</h1>
				</div>
				<Button size='sm' onClick={() => setDialog({ mode: 'create' })}>
					<PlusIcon />
					{text.newRoutine}
				</Button>
			</header>

			<main className='flex flex-col gap-4 p-4'>
				{error && <ScheduleError message={error} onRetry={reload} retrying={false} />}
				{actionError && (
					<Alert status='error'>
						<AlertDescription>{actionError}</AlertDescription>
					</Alert>
				)}
				{!entries && !error && <WeekSkeleton />}

				{entries && entries.length === 0 && (
					<Empty>
						<EmptyHeader>
							<EmptyMedia variant='icon'>
								<CalendarRangeIcon />
							</EmptyMedia>
							<EmptyTitle>{text.empty}</EmptyTitle>
							<EmptyDescription>{text.emptyDescription}</EmptyDescription>
						</EmptyHeader>
					</Empty>
				)}

				{entries && entries.length > 0 && (
					<>
						<RoutineTimeline
							routines={sorted.map((entry) => entry.detail)}
							today={today}
							selectedId={selected?.summary.id ?? null}
							onSelect={setSelectedId}
						/>

						<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]'>
							<ul className='flex flex-col gap-3'>
								{sorted.map((entry) => (
									<RoutineCard
										key={entry.summary.id}
										entry={entry}
										today={today}
										selected={entry.summary.id === selected?.summary.id}
										onSelect={() => setSelectedId(entry.summary.id)}
										onDuplicate={() =>
											setDialog({ mode: 'duplicate', routineId: entry.summary.id })
										}
										onEdit={() => setDialog({ mode: 'edit', routineId: entry.summary.id })}
										onDelete={() => setDeleting(entry.summary.id)}
									/>
								))}
							</ul>

							{selected && <RoutineChanges current={selected} previous={previous} />}
						</div>
					</>
				)}
			</main>

			<RoutineDialog
				state={dialog}
				entries={dialogEntries}
				today={today}
				onClose={() => setDialog(null)}
				onSaved={() => {
					setDialog(null);
					reload();
				}}
			/>

			<DeleteRoutineDialog
				entry={deletingEntry}
				today={today}
				onClose={() => setDeleting(null)}
				onConfirm={(entry) => handleDelete(entry.summary.id)}
				onEditValidity={(entry) => {
					setDeleting(null);
					setDialog({ mode: 'edit', routineId: entry.summary.id });
				}}
			/>
		</div>
	);
}
