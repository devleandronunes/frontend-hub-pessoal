'use client';

import { useEffect, useState } from 'react';
import { getNote } from '@/services/notes-service';

export function useNoteTitle(noteId: string | null) {
	const [loaded, setLoaded] = useState<{ id: string; title: string | null } | null>(null);

	useEffect(() => {
		if (!noteId) {
			return;
		}

		let cancelled = false;
		getNote(noteId)
			.then((note) => !cancelled && setLoaded({ id: noteId, title: note.title }))
			.catch(() => !cancelled && setLoaded({ id: noteId, title: null }));

		return () => {
			cancelled = true;
		};
	}, [noteId]);

	return loaded && loaded.id === noteId ? loaded.title : null;
}
