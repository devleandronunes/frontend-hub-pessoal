'use client';

import { FileTextIcon } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useNoteTitle } from '@/hooks/use-note-title';
import { useTranslation } from '@/hooks/use-translation';
import { getErrorMessage } from '@/lib/error-message';
import { getTree, type NoteTreeNode } from '@/services/notes-service';

function flattenNotes(nodes: NoteTreeNode[]): { id: string; name: string }[] {
	return nodes.flatMap((node) =>
		node.type === 'note' ? [{ id: node.id, name: node.name }] : flattenNotes(node.children),
	);
}

export function NoteLink({
	noteId,
	onLink,
}: {
	noteId: string | null;
	onLink: (noteId: string) => void;
}) {
	const { t } = useTranslation();
	const title = useNoteTitle(noteId);
	const [choosing, setChoosing] = useState(false);

	if (noteId) {
		return (
			<p className='flex items-center gap-2 text-sm'>
				<FileTextIcon className='size-4 shrink-0 text-muted-foreground' aria-hidden='true' />
				<span className='min-w-0 flex-1 truncate'>{title ?? t.calendar.detail.noteLabel}</span>
				<Link
					href={`/notes/${noteId}`}
					className='shrink-0 font-medium text-foreground underline underline-offset-2 dark:text-primary'
				>
					{t.calendar.detail.openNote} ›
				</Link>
			</p>
		);
	}

	if (choosing) {
		return (
			<NotePicker
				onPick={(id) => {
					setChoosing(false);
					onLink(id);
				}}
				onCancel={() => setChoosing(false)}
			/>
		);
	}

	return (
		<p className='flex items-center gap-2 text-sm'>
			<FileTextIcon className='size-4 shrink-0 text-muted-foreground' aria-hidden='true' />
			<span className='flex-1 text-muted-foreground'>{t.calendar.detail.noNote}</span>
			<Button variant='ghost' size='xs' onClick={() => setChoosing(true)}>
				{t.calendar.detail.linkNote}
			</Button>
		</p>
	);
}

function NotePicker({ onPick, onCancel }: { onPick: (id: string) => void; onCancel: () => void }) {
	const { t } = useTranslation();
	const [notes, setNotes] = useState<{ id: string; name: string }[] | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		getTree()
			.then((tree) => setNotes(flattenNotes(tree)))
			.catch((caught) => setError(getErrorMessage(caught, t.calendar.detail.notesFailed)));
	}, [t.calendar.detail.notesFailed]);

	return (
		<div className='flex flex-col gap-1 rounded border-2 p-2'>
			<p className='font-head text-xs'>{t.calendar.detail.chooseNote}</p>
			{error && <p className='text-destructive text-xs'>{error}</p>}
			<ul className='flex max-h-40 flex-col overflow-y-auto'>
				{notes?.map((note) => (
					<li key={note.id}>
						<button
							type='button'
							onClick={() => onPick(note.id)}
							className='w-full rounded px-2 py-1 text-left text-sm hover:bg-accent'
						>
							{note.name}
						</button>
					</li>
				))}
			</ul>
			<Button variant='ghost' size='xs' onClick={onCancel} className='self-end'>
				{t.common.cancel}
			</Button>
		</div>
	);
}

export { flattenNotes };
