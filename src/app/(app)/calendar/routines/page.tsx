'use client';

import { Suspense } from 'react';
import { RoutinesView } from '@/components/calendar/routines-view';
import { Spinner } from '@/components/ui/spinner';

export default function RoutinesPage() {
	return (
		<Suspense fallback={<Spinner className='m-8 size-8' />}>
			<RoutinesView />
		</Suspense>
	);
}
