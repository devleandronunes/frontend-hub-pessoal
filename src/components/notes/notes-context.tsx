'use client';

import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { getTree, type NoteTreeNode } from '@/services/notes-service';

type NotesTreeContextValue = {
	tree: NoteTreeNode[];
	loading: boolean;
	loaded: boolean;
	refreshTree: () => Promise<void>;
	error: string | null;
	showError: (message: string) => void;
	dismissError: () => void;
};

const NotesTreeContext = createContext<NotesTreeContextValue | null>(null);

export function NotesTreeProvider({ children }: { children: ReactNode }) {
	const [tree, setTree] = useState<NoteTreeNode[]>([]);
	const [loading, setLoading] = useState(true);
	const [loaded, setLoaded] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const refreshTree = useCallback(async () => {
		const data = await getTree();
		setTree(data);
	}, []);

	const showError = useCallback((message: string) => {
		setError(message);
	}, []);

	const dismissError = useCallback(() => {
		setError(null);
	}, []);

	useEffect(() => {
		getTree()
			.then((data) => {
				setTree(data);
				setLoaded(true);
			})
			.finally(() => setLoading(false));
	}, []);

	useEffect(() => {
		if (!error) {
			return;
		}
		const timeout = setTimeout(() => setError(null), 5000);
		return () => clearTimeout(timeout);
	}, [error]);

	return (
		<NotesTreeContext.Provider
			value={{ tree, loading, loaded, refreshTree, error, showError, dismissError }}
		>
			{children}
		</NotesTreeContext.Provider>
	);
}

export function useNotesTree() {
	const context = useContext(NotesTreeContext);
	if (!context) {
		throw new Error('useNotesTree deve ser usado dentro de NotesTreeProvider');
	}

	return context;
}
