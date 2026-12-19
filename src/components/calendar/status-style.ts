import type { WorkStatus } from '@/services/schedule-service';

export const statusBlockClasses: Record<WorkStatus, string> = {
	Todo: 'border-tuatara-500 bg-card',
	InProgress: 'border-supernova-500 bg-supernova-100 dark:bg-supernova-950',
	Done: 'border-green-600 bg-green-100 opacity-80 dark:bg-green-950',
};

export const statusDotClasses: Record<WorkStatus, string> = {
	Todo: 'bg-tuatara-500',
	InProgress: 'bg-supernova-500',
	Done: 'bg-green-600',
};
