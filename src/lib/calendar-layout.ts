import { timeToMinutes } from '@/lib/calendar-dates';
import type { ScheduleItem } from '@/services/schedule-service';

export const WINDOW_START_MINUTES = 7 * 60;
export const WINDOW_END_MINUTES = 20 * 60;
export const MIN_BLOCK_MINUTES = 30;

export type PlacedItem = {
	item: ScheduleItem;
	lane: number;
	lanes: number;
};

export function isOutsideWindow(item: ScheduleItem): boolean {
	return (
		timeToMinutes(item.startTime) >= WINDOW_END_MINUTES ||
		timeToMinutes(item.endTime) <= WINDOW_START_MINUTES
	);
}

export function placeItems(items: ScheduleItem[]): PlacedItem[] {
	const visible = items
		.filter((item) => !isOutsideWindow(item))
		.sort(
			(a, b) =>
				timeToMinutes(a.startTime) - timeToMinutes(b.startTime) ||
				timeToMinutes(b.endTime) - timeToMinutes(a.endTime),
		);

	const placed: PlacedItem[] = [];
	let cluster: PlacedItem[] = [];
	let laneEnds: number[] = [];
	let clusterEnd = 0;

	function closeCluster() {
		for (const entry of cluster) {
			entry.lanes = laneEnds.length;
		}
		placed.push(...cluster);
		cluster = [];
		laneEnds = [];
	}

	for (const item of visible) {
		const start = timeToMinutes(item.startTime);
		const end = Math.max(timeToMinutes(item.endTime), start + MIN_BLOCK_MINUTES);

		if (cluster.length > 0 && start >= clusterEnd) {
			closeCluster();
		}

		let lane = laneEnds.findIndex((laneEnd) => laneEnd <= start);
		if (lane === -1) {
			lane = laneEnds.length;
		}

		laneEnds[lane] = end;
		clusterEnd = cluster.length === 0 ? end : Math.max(clusterEnd, end);
		cluster.push({ item, lane, lanes: 1 });
	}

	closeCluster();
	return placed;
}

export function blockGeometry(
	item: Pick<ScheduleItem, 'startTime' | 'endTime'>,
	hourHeight: number,
): { top: number; height: number } {
	const start = Math.max(timeToMinutes(item.startTime), WINDOW_START_MINUTES);
	const end = Math.min(
		Math.max(timeToMinutes(item.endTime), timeToMinutes(item.startTime) + MIN_BLOCK_MINUTES),
		WINDOW_END_MINUTES,
	);

	return {
		top: ((start - WINDOW_START_MINUTES) / 60) * hourHeight,
		height: ((end - start) / 60) * hourHeight,
	};
}

export function gridHeight(hourHeight: number): number {
	return ((WINDOW_END_MINUTES - WINDOW_START_MINUTES) / 60) * hourHeight;
}

export function hourMarks(): number[] {
	const first = WINDOW_START_MINUTES / 60;
	const last = WINDOW_END_MINUTES / 60;
	return Array.from({ length: last - first }, (_, index) => first + index);
}
