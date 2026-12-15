'use client';

import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';

export default function HomePage() {
	const { t } = useTranslation();

	return (
		<main className='flex flex-col gap-4 p-8'>
			<Card className='w-full max-w-sm [--card-spacing:--spacing(5)]'>
				<CardHeader>
					<CardTitle>{t.sidebar.notes}</CardTitle>
				</CardHeader>
				<CardContent>
					<Link href='/notes' className={buttonVariants()}>
						{t.home.open}
					</Link>
				</CardContent>
			</Card>
		</main>
	);
}
