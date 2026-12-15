'use client';

import { FileTextIcon } from 'lucide-react';
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from '@/components/ui/empty';
import { useTranslation } from '@/hooks/use-translation';

export default function NotesPage() {
	const { t } = useTranslation();

	return (
		<div className='flex h-full items-center justify-center p-6'>
			<Empty>
				<EmptyHeader>
					<EmptyMedia variant='icon'>
						<FileTextIcon />
					</EmptyMedia>
					<EmptyTitle>{t.notes.emptyTitle}</EmptyTitle>
					<EmptyDescription>{t.notes.emptyDescription}</EmptyDescription>
				</EmptyHeader>
			</Empty>
		</div>
	);
}
