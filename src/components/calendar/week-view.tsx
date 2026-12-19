'use client';

import { CalendarRangeIcon, PlusIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useNow } from '@/hooks/use-now';
import { prefetchSchedule, useSchedule } from '@/hooks/use-schedule';
import { useTranslation } from '@/hooks/use-translation';
import { addDays, isIsoDate, startOfWeek, toIsoDate, weekDates } from '@/lib/calendar-dates';
import { itemKey, type ScheduleDay } from '@/services/schedule-service';
import { BottomSheet } from './bottom-sheet';
import { DayPanel } from './day-panel';
import { DayStrip } from './day-strip';
import { DayTimeline } from './day-timeline';
import { DesktopOnlyNotice } from './desktop-only-notice';
import { type ItemDraft, ItemForm } from './item-form';
import { OccurrenceDetail } from './occurrence-detail';
import { ScheduleError } from './schedule-error';
import { TABLET_HOUR_HEIGHT, WeekGrid } from './week-grid';
import { WeekHeader } from './week-header';
import { PanelSkeleton, WeekSkeleton } from './week-skeleton';

export function WeekView() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const now = useNow();
	const today = now ? toIsoDate(now) : null;
	const dateParam = searchParams.get('date');
	const selectedDate = isIsoDate(dateParam) ? dateParam : today;

	if (!selectedDate) {
		return (
			<div className='flex h-screen flex-col'>
				<PanelSkeleton />
			</div>
		);
	}

	return (
		<WeekContent
			selectedDate={selectedDate}
			today={today}
			now={now}
			onNavigate={(date) => router.replace(`/calendar?date=${date}`, { scroll: false })}
		/>
	);
}

function WeekContent({
	selectedDate,
	today,
	now,
	onNavigate,
}: {
	selectedDate: string;
	today: string | null;
	now: Date | null;
	onNavigate: (date: string) => void;
}) {
	const { t } = useTranslation();
	const breakpoint = useBreakpoint();
	const isMobile = breakpoint === 'mobile';
	const isTablet = breakpoint === 'tablet';
	const dates = useMemo(() => weekDates(selectedDate), [selectedDate]);
	const from = startOfWeek(selectedDate);
	const to = addDays(from, 6);
	const { schedule, error, loading, isInitialLoad, reload } = useSchedule(from, to);
	const [selected, setSelected] = useState<{ date: string; key: string } | null>(null);
	const [mode, setMode] = useState<'detail' | 'new' | 'edit'>('detail');
	const [draft, setDraft] = useState<ItemDraft | null>(null);

	useEffect(() => {
		if (!schedule) {
			return;
		}

		prefetchSchedule(addDays(from, -7), addDays(to, -7));
		prefetchSchedule(addDays(from, 7), addDays(to, 7));
	}, [schedule, from, to]);

	const days = useMemo(
		() => new Map<string, ScheduleDay>((schedule?.days ?? []).map((day) => [day.date, day])),
		[schedule],
	);
	const day = days.get(selectedDate) ?? null;
	const selectedKey = selected?.date === selectedDate ? selected.key : null;
	const selectedItem = day?.items.find((item) => itemKey(item) === selectedKey) ?? null;

	const dateRef = useRef(selectedDate);
	dateRef.current = selectedDate;

	function goTo(date: string) {
		dateRef.current = date;
		setSelected(null);
		setMode('detail');
		onNavigate(date);
	}

	function shiftWeek(weeks: number) {
		goTo(addDays(dateRef.current, weeks * 7));
	}

	const header = (
		<WeekHeader
			date={selectedDate}
			routine={day?.routine ?? null}
			onPrevious={() => shiftWeek(-1)}
			onNext={() => shiftWeek(1)}
			onToday={() => goTo(today ?? selectedDate)}
			startActions={
				isMobile ? undefined : (
					<Link
						href={`/calendar/routines?date=${selectedDate}`}
						className={buttonVariants({ variant: 'outline', size: 'sm' })}
					>
						<CalendarRangeIcon />
						{t.calendar.routines.link}
					</Link>
				)
			}
			endActions={
				isMobile ? undefined : (
					<Button
						size='sm'
						onClick={() => {
							setSelected(null);
							setMode('new');
						}}
					>
						<PlusIcon />
						{t.calendar.form.newTitle}
					</Button>
				)
			}
		/>
	);

	const errorBanner = error && (
		<div className='mb-4'>
			<ScheduleError message={error} onRetry={reload} retrying={loading} />
		</div>
	);

	const detailPanel = (
		<DayPanel
			date={selectedDate}
			day={day}
			selectedKey={selectedKey}
			onSelectItem={(key) => setSelected({ date: selectedDate, key })}
			onAddItem={isMobile ? undefined : () => setMode('new')}
			detail={
				selectedItem && (
					<OccurrenceDetail
						key={itemKey(selectedItem)}
						date={selectedDate}
						item={selectedItem}
						routineId={day?.routine?.id ?? null}
						onEdit={() => setMode('edit')}
						onRemoved={() => setSelected(null)}
					/>
				)
			}
		/>
	);

	const form = (
		<ItemForm
			mode={mode === 'edit' ? 'edit' : 'new'}
			date={selectedDate}
			day={day}
			item={mode === 'edit' ? (selectedItem ?? undefined) : undefined}
			onDraftChange={mode === 'new' ? setDraft : undefined}
			onCancel={() => setMode('detail')}
			onSaved={(saved) => {
				setMode('detail');
				setSelected(saved ? { date: selectedDate, key: itemKey(saved) } : null);
			}}
		/>
	);

	if (isMobile) {
		return (
			<div className='flex min-h-screen flex-col pb-16'>
				{header}
				<DayStrip
					dates={dates}
					days={days}
					selectedDate={selectedDate}
					today={today}
					onSelectDay={(date) => {
						setSelected(null);
						setMode('detail');
						onNavigate(date);
					}}
					onPrevious={() => shiftWeek(-1)}
					onNext={() => shiftWeek(1)}
				/>
				<main className='flex-1 p-3'>
					{errorBanner}
					{isInitialLoad && <WeekSkeleton />}
					{schedule && (
						<DayTimeline
							day={day}
							isToday={selectedDate === today}
							now={now}
							selectedKey={selectedKey}
							onSelectItem={(key) => {
								setSelected({ date: selectedDate, key });
								setMode('detail');
							}}
						/>
					)}
				</main>
				<BottomSheet
					open={selectedItem !== null}
					title={t.calendar.panel.label}
					onClose={() => {
						setSelected(null);
						setMode('detail');
					}}
				>
					{mode === 'detail' ? detailPanel : <DesktopOnlyNotice onBack={() => setMode('detail')} />}
				</BottomSheet>
			</div>
		);
	}

	return (
		<div className={isTablet ? 'flex min-h-screen flex-col' : 'flex h-screen flex-col'}>
			{header}
			<div className={isTablet ? 'flex min-h-0 flex-1 flex-col' : 'flex min-h-0 flex-1'}>
				<main className='min-w-0 flex-1 overflow-auto p-4'>
					{errorBanner}
					{isInitialLoad && <WeekSkeleton />}
					{schedule && (
						<WeekGrid
							dates={dates}
							days={days}
							selectedDate={selectedDate}
							selectedKey={selectedKey}
							today={today}
							now={now}
							compact={isTablet}
							hourHeight={isTablet ? TABLET_HOUR_HEIGHT : undefined}
							ghost={mode === 'new' && draft ? { date: selectedDate, ...draft } : null}
							onSelectDay={(date) => {
								setSelected(null);
								setMode('detail');
								onNavigate(date);
							}}
							onSelectItem={(date, key) => {
								setSelected({ date, key });
								setMode('detail');
								if (date !== selectedDate) {
									onNavigate(date);
								}
							}}
						/>
					)}
				</main>

				<aside
					aria-label={t.calendar.panel.label}
					className={
						isTablet
							? 'w-full shrink-0 border-border border-t-2'
							: 'w-[360px] shrink-0 overflow-y-auto border-border border-l-2'
					}
				>
					{isInitialLoad ? <PanelSkeleton /> : mode !== 'detail' ? form : detailPanel}
				</aside>
			</div>
		</div>
	);
}
