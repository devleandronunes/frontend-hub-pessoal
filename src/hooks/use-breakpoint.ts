'use client';

import { useSyncExternalStore } from 'react';

export type Breakpoint = 'mobile' | 'tablet' | 'desktop';

const MOBILE_QUERY = '(max-width: 639px)';
const TABLET_QUERY = '(min-width: 640px) and (max-width: 1023px)';

function subscribe(listener: () => void) {
	const queries = [window.matchMedia(MOBILE_QUERY), window.matchMedia(TABLET_QUERY)];

	for (const query of queries) {
		query.addEventListener('change', listener);
	}

	return () => {
		for (const query of queries) {
			query.removeEventListener('change', listener);
		}
	};
}

function getSnapshot(): Breakpoint {
	if (window.matchMedia(MOBILE_QUERY).matches) {
		return 'mobile';
	}

	return window.matchMedia(TABLET_QUERY).matches ? 'tablet' : 'desktop';
}

export function useBreakpoint(): Breakpoint {
	return useSyncExternalStore(subscribe, getSnapshot, () => 'desktop');
}
