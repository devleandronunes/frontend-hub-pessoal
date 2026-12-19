'use client';

import { Suspense } from 'react';
import { WeekView } from '@/components/calendar/week-view';
import { Spinner } from '@/components/ui/spinner';

export default function CalendarPage() {
	return (
		<Suspense fallback={<Spinner className='m-8 size-8' />}>
			<WeekView />
		</Suspense>
	);
}
