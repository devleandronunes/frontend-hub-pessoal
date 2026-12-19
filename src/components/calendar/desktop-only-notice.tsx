'use client';

import { MonitorIcon } from 'lucide-react';
import Link from 'next/link';
import { Button, buttonVariants } from '@/components/ui/button';
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from '@/components/ui/empty';
import { useTranslation } from '@/hooks/use-translation';

export function DesktopOnlyNotice({
	backHref,
	onBack,
}: {
	backHref?: string;
	onBack?: () => void;
}) {
	const { t } = useTranslation();

	return (
		<div className='flex min-h-[60vh] items-center p-4'>
			<Empty>
				<EmptyHeader>
					<EmptyMedia variant='icon'>
						<MonitorIcon />
					</EmptyMedia>
					<EmptyTitle>{t.calendar.compact.desktopOnlyTitle}</EmptyTitle>
					<EmptyDescription>{t.calendar.compact.desktopOnlyDescription}</EmptyDescription>
				</EmptyHeader>
				{backHref ? (
					<Link href={backHref} className={buttonVariants({ size: 'sm' })}>
						{t.calendar.compact.backToCalendar}
					</Link>
				) : (
					<Button size='sm' onClick={onBack}>
						{t.calendar.compact.backToCalendar}
					</Button>
				)}
			</Empty>
		</div>
	);
}
