'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { getRoutine, type RoutineDetail } from '@/services/routines-service';

const cache = new Map<string, RoutineDetail>();
const listeners = new Set<() => void>();
let version = 0;

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export function invalidateRoutines() {
	cache.clear();
	version += 1;
	for (const listener of listeners) {
		listener();
	}
}

export function useRoutine(id: string | null) {
	const currentVersion = useSyncExternalStore(
		subscribe,
		() => version,
		() => 0,
	);
	const [loaded, setLoaded] = useState<{
		id: string;
		version: number;
		routine: RoutineDetail;
	} | null>(null);

	useEffect(() => {
		if (!id) {
			return;
		}

		const cached = cache.get(id);

		if (cached) {
			setLoaded({ id, version: currentVersion, routine: cached });
			return;
		}

		let cancelled = false;
		getRoutine(id)
			.then((routine) => {
				cache.set(id, routine);
				if (!cancelled) {
					setLoaded({ id, version: currentVersion, routine });
				}
			})
			.catch(() => {});

		return () => {
			cancelled = true;
		};
	}, [id, currentVersion]);

	return loaded && loaded.id === id && loaded.version === currentVersion ? loaded.routine : null;
}
