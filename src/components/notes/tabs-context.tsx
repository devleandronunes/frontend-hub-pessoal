'use client';

import { arrayMove } from '@dnd-kit/sortable';
import { useParams, usePathname, useRouter } from 'next/navigation';
import {
	createContext,
	type ReactNode,
	type SetStateAction,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
} from 'react';
import { useNotesTree } from '@/components/notes/notes-context';
import {
	DEFAULT_TAB_GROUP_COLOR,
	isTabGroupColor,
	TAB_GROUP_COLORS,
	type TabGroupColor,
} from '@/components/notes/tab-group-colors';
import { usePersistentState } from '@/hooks/use-persistent-state';
import type { NoteTreeNode } from '@/services/notes-service';

const STORAGE_KEY = 'hub-pessoal:notes-tabs';
const DEFAULT_GROUP_NAME = 'Group';

export type NoteTab = { id: string; preview: boolean; groupId?: string };

export type TabGroup = { id: string; name: string; color: TabGroupColor; collapsed: boolean };

type StoredTabs = { tabs: NoteTab[]; groups: TabGroup[]; lastActiveId: string | null };

const EMPTY_STORED_TABS: StoredTabs = { tabs: [], groups: [], lastActiveId: null };

type NoteTabsContextValue = {
	tabs: NoteTab[];
	groups: TabGroup[];
	activeId: string | null;
	titleOf: (id: string) => string;
	groupOfNote: (id: string) => TabGroup | undefined;
	openTab: (id: string, options?: { preview: boolean }) => void;
	pinTab: (id: string) => void;
	closeTab: (id: string) => void;
	closeOthers: (id: string) => void;
	closeAll: () => void;
	moveTab: (id: string, overId: string) => void;
	groupTab: (id: string) => string;
	addToGroup: (id: string, groupId: string) => void;
	removeFromGroup: (id: string) => void;
	toggleGroup: (groupId: string) => void;
	updateGroup: (groupId: string, patch: Partial<Pick<TabGroup, 'name' | 'color'>>) => void;
	ungroup: (groupId: string) => void;
	closeGroup: (groupId: string) => void;
};

const NoteTabsContext = createContext<NoteTabsContextValue | null>(null);

function parseGroup(value: unknown): TabGroup | null {
	if (typeof value !== 'object' || value === null) {
		return null;
	}

	const { id, name, color, collapsed } = value as Record<string, unknown>;
	if (typeof id !== 'string' || typeof name !== 'string') {
		return null;
	}

	return {
		id,
		name,
		color: isTabGroupColor(color) ? color : DEFAULT_TAB_GROUP_COLOR,
		collapsed: collapsed === true,
	};
}

function parseStoredTabs(value: unknown): StoredTabs | null {
	if (typeof value !== 'object' || value === null) {
		return null;
	}

	const { tabs, groups, lastActiveId } = value as {
		tabs?: unknown;
		groups?: unknown;
		lastActiveId?: unknown;
	};
	if (!Array.isArray(tabs)) {
		return null;
	}

	const parsedGroups = (Array.isArray(groups) ? groups : [])
		.map(parseGroup)
		.filter((group): group is TabGroup => group !== null);

	const parsedTabs = tabs
		.filter(
			(tab): tab is NoteTab =>
				typeof tab === 'object' &&
				tab !== null &&
				typeof tab.id === 'string' &&
				typeof tab.preview === 'boolean',
		)
		.filter((tab, index, all) => all.findIndex((other) => other.id === tab.id) === index)
		.map((tab) => {
			const groupId = parsedGroups.some((group) => group.id === tab.groupId)
				? tab.groupId
				: undefined;
			return groupId
				? { id: tab.id, preview: false, groupId }
				: { id: tab.id, preview: tab.preview };
		});

	return normalize({
		tabs: parsedTabs,
		groups: parsedGroups,
		lastActiveId: typeof lastActiveId === 'string' ? lastActiveId : null,
	});
}

// Keeps every group's tabs side by side (the group sits where its first tab is) and drops groups
// that no longer have tabs. Returns the same object when nothing needed fixing.
function normalize(state: StoredTabs): StoredTabs {
	const ordered: NoteTab[] = [];
	const placed = new Set<string>();

	for (const tab of state.tabs) {
		if (!tab.groupId) {
			ordered.push(tab);
			continue;
		}

		if (placed.has(tab.groupId)) {
			continue;
		}

		placed.add(tab.groupId);
		ordered.push(...state.tabs.filter((other) => other.groupId === tab.groupId));
	}

	const groups = state.groups.filter((group) => placed.has(group.id));
	const sameTabs = ordered.every((tab, index) => tab === state.tabs[index]);
	if (sameTabs && groups.length === state.groups.length) {
		return state;
	}

	return { ...state, tabs: ordered, groups };
}

function collectTitles(nodes: NoteTreeNode[], titles: Map<string, string>) {
	for (const node of nodes) {
		if (node.type === 'note') {
			titles.set(node.id, node.name);
		}
		collectTitles(node.children, titles);
	}
	return titles;
}

// Moves a tab to the end of its (new) group's block.
function placeAtEndOfGroup(tabs: NoteTab[], moved: NoteTab): NoteTab[] {
	const rest = tabs.filter((tab) => tab.id !== moved.id);
	let lastIndex = -1;
	rest.forEach((tab, index) => {
		if (tab.groupId === moved.groupId) {
			lastIndex = index;
		}
	});

	if (lastIndex === -1) {
		return [...rest, moved];
	}

	return [...rest.slice(0, lastIndex + 1), moved, ...rest.slice(lastIndex + 1)];
}

export function NoteTabsProvider({ children }: { children: ReactNode }) {
	const router = useRouter();
	const params = useParams<{ id?: string }>();
	const pathname = usePathname();
	const { tree, loaded } = useNotesTree();
	const [stored, setStored] = usePersistentState(STORAGE_KEY, EMPTY_STORED_TABS, parseStoredTabs);
	const restoredRef = useRef(false);

	const { tabs, groups, lastActiveId } = stored;

	const update = useCallback(
		(change: (current: StoredTabs) => StoredTabs) => {
			setStored((current) => normalize(change(current)));
		},
		[setStored],
	);

	const setTabs = useCallback(
		(change: SetStateAction<NoteTab[]>) => {
			update((current) => {
				const next = typeof change === 'function' ? change(current.tabs) : change;
				return next === current.tabs ? current : { ...current, tabs: next };
			});
		},
		[update],
	);

	const activeId = params.id ?? null;
	const titles = useMemo(() => collectTitles(tree, new Map()), [tree]);
	const activeKnown = activeId !== null && titles.has(activeId);

	const titleOf = useCallback((id: string) => titles.get(id) ?? 'Untitled', [titles]);

	const groupOfNote = useCallback(
		(id: string) => {
			const groupId = tabs.find((tab) => tab.id === id)?.groupId;
			return groupId ? groups.find((group) => group.id === groupId) : undefined;
		},
		[tabs, groups],
	);

	const openTab = useCallback(
		(id: string, options: { preview: boolean } = { preview: true }) => {
			setTabs((current) => {
				const existing = current.find((tab) => tab.id === id);
				if (existing) {
					if (!existing.preview || options.preview) {
						return current;
					}
					return current.map((tab) => (tab.id === id ? { id, preview: false } : tab));
				}

				const previewIndex = current.findIndex((tab) => tab.preview);
				if (options.preview && previewIndex !== -1) {
					return current.map((tab, index) =>
						index === previewIndex ? { id, preview: true } : tab,
					);
				}

				return [...current, { id, preview: options.preview }];
			});
		},
		[setTabs],
	);

	const pinTab = useCallback((id: string) => openTab(id, { preview: false }), [openTab]);

	useEffect(() => {
		if (activeId && activeKnown) {
			openTab(activeId);
			update((current) => {
				const groupId = current.tabs.find((tab) => tab.id === activeId)?.groupId;
				const reveal = current.groups.some((group) => group.id === groupId && group.collapsed);
				if (current.lastActiveId === activeId && !reveal) {
					return current;
				}

				return {
					...current,
					lastActiveId: activeId,
					groups: reveal
						? current.groups.map((group) =>
								group.id === groupId ? { ...group, collapsed: false } : group,
							)
						: current.groups,
				};
			});
		}
	}, [activeId, activeKnown, openTab, update]);

	useEffect(() => {
		if (!loaded || restoredRef.current) {
			return;
		}

		restoredRef.current = true;

		if (
			pathname === '/notes' &&
			lastActiveId &&
			titles.has(lastActiveId) &&
			tabs.some((tab) => tab.id === lastActiveId)
		) {
			router.replace(`/notes/${lastActiveId}`);
		}
	}, [loaded, pathname, lastActiveId, titles, tabs, router]);

	useEffect(() => {
		if (!loaded) {
			return;
		}

		setTabs((current) => {
			const kept = current.filter((tab) => titles.has(tab.id));
			return kept.length === current.length ? current : kept;
		});
	}, [loaded, titles, setTabs]);

	// Closes the given tabs; when the active one is among them, goes to the nearest tab that stays.
	const closeTabs = useCallback(
		(ids: string[]) => {
			const closing = new Set(ids);
			const remaining = tabs.filter((tab) => !closing.has(tab.id));
			if (remaining.length === tabs.length) {
				return;
			}

			setTabs(remaining);

			if (activeId && closing.has(activeId)) {
				const index = tabs.findIndex((tab) => tab.id === activeId);
				const next =
					tabs.slice(index + 1).find((tab) => !closing.has(tab.id)) ??
					tabs
						.slice(0, index)
						.reverse()
						.find((tab) => !closing.has(tab.id));
				router.push(next ? `/notes/${next.id}` : '/notes');
			}
		},
		[tabs, activeId, router, setTabs],
	);

	const closeTab = useCallback((id: string) => closeTabs([id]), [closeTabs]);

	const closeOthers = useCallback(
		(id: string) => {
			setTabs((current) =>
				current
					.filter((tab) => tab.id === id)
					.map((tab) => (tab.groupId ? tab : { id, preview: false })),
			);

			if (activeId !== id) {
				router.push(`/notes/${id}`);
			}
		},
		[activeId, router, setTabs],
	);

	const closeAll = useCallback(() => {
		setTabs([]);

		if (activeId) {
			router.push('/notes');
		}
	}, [activeId, router, setTabs]);

	const moveTab = useCallback(
		(id: string, overId: string) => {
			setTabs((current) => {
				const from = current.findIndex((tab) => tab.id === id);
				const to = current.findIndex((tab) => tab.id === overId);
				if (from === -1 || to === -1 || from === to) {
					return current;
				}

				// Dropping a tab on another one puts it in that tab's group (or takes it out of its own).
				const target = current[to];
				const source = current[from];
				if (!target || !source) {
					return current;
				}

				const moved = target.groupId
					? { id, preview: false, groupId: target.groupId }
					: { id, preview: source.preview };
				return arrayMove(current, from, to).map((tab) => (tab.id === id ? moved : tab));
			});
		},
		[setTabs],
	);

	const groupTab = useCallback(
		(id: string) => {
			const groupId = crypto.randomUUID();
			update((current) => {
				if (!current.tabs.some((tab) => tab.id === id)) {
					return current;
				}

				const used = new Set(current.groups.map((group) => group.color));
				const color =
					TAB_GROUP_COLORS.find((candidate) => !used.has(candidate.id))?.id ??
					TAB_GROUP_COLORS[current.groups.length % TAB_GROUP_COLORS.length]?.id ??
					DEFAULT_TAB_GROUP_COLOR;

				return {
					...current,
					groups: [
						...current.groups,
						{ id: groupId, name: DEFAULT_GROUP_NAME, color, collapsed: false },
					],
					tabs: current.tabs.map((tab) => (tab.id === id ? { id, preview: false, groupId } : tab)),
				};
			});
			return groupId;
		},
		[update],
	);

	const addToGroup = useCallback(
		(id: string, groupId: string) => {
			update((current) => {
				const tab = current.tabs.find((candidate) => candidate.id === id);
				if (!tab || tab.groupId === groupId || !current.groups.some((g) => g.id === groupId)) {
					return current;
				}

				return {
					...current,
					tabs: placeAtEndOfGroup(current.tabs, { id, preview: false, groupId }),
				};
			});
		},
		[update],
	);

	const removeFromGroup = useCallback(
		(id: string) => {
			update((current) => {
				const tab = current.tabs.find((candidate) => candidate.id === id);
				if (!tab?.groupId) {
					return current;
				}

				// Like Chrome, the tab lands right after the group it left.
				const rest = current.tabs.filter((candidate) => candidate.id !== id);
				let lastIndex = -1;
				rest.forEach((candidate, index) => {
					if (candidate.groupId === tab.groupId) {
						lastIndex = index;
					}
				});
				const freed = { id, preview: false };
				const at = lastIndex === -1 ? current.tabs.indexOf(tab) : lastIndex + 1;
				return { ...current, tabs: [...rest.slice(0, at), freed, ...rest.slice(at)] };
			});
		},
		[update],
	);

	const toggleGroup = useCallback(
		(groupId: string) => {
			update((current) => ({
				...current,
				groups: current.groups.map((group) =>
					group.id === groupId ? { ...group, collapsed: !group.collapsed } : group,
				),
			}));
		},
		[update],
	);

	const updateGroup = useCallback(
		(groupId: string, patch: Partial<Pick<TabGroup, 'name' | 'color'>>) => {
			update((current) => ({
				...current,
				groups: current.groups.map((group) =>
					group.id === groupId ? { ...group, ...patch } : group,
				),
			}));
		},
		[update],
	);

	const ungroup = useCallback(
		(groupId: string) => {
			update((current) => ({
				...current,
				tabs: current.tabs.map((tab) =>
					tab.groupId === groupId ? { id: tab.id, preview: false } : tab,
				),
			}));
		},
		[update],
	);

	const closeGroup = useCallback(
		(groupId: string) => {
			closeTabs(tabs.filter((tab) => tab.groupId === groupId).map((tab) => tab.id));
		},
		[tabs, closeTabs],
	);

	return (
		<NoteTabsContext.Provider
			value={{
				tabs,
				groups,
				activeId,
				titleOf,
				groupOfNote,
				openTab,
				pinTab,
				closeTab,
				closeOthers,
				closeAll,
				moveTab,
				groupTab,
				addToGroup,
				removeFromGroup,
				toggleGroup,
				updateGroup,
				ungroup,
				closeGroup,
			}}
		>
			{children}
		</NoteTabsContext.Provider>
	);
}

export function useNoteTabs() {
	const context = useContext(NoteTabsContext);
	if (!context) {
		throw new Error('useNoteTabs must be used inside NoteTabsProvider');
	}

	return context;
}
