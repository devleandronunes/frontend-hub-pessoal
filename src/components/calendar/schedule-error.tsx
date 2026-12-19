'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';

export function ScheduleError({
	message,
	onRetry,
	retrying,
}: {
	message: string;
	onRetry: () => void;
	retrying: boolean;
}) {
	const { t } = useTranslation();

	return (
		<Alert status='error'>
			<AlertDescription>
				<p>{message}</p>
				<Button size='sm' onClick={onRetry} disabled={retrying}>
					{t.calendar.retry}
				</Button>
			</AlertDescription>
		</Alert>
	);
}
