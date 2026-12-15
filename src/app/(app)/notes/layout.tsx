'use client';

import { PanelLeftCloseIcon, PanelLeftIcon, XIcon } from 'lucide-react';
import { NoteTabs } from '@/components/notes/note-tabs';
import { NoteTree } from '@/components/notes/note-tree';
import { NotesTreeProvider, useNotesTree } from '@/components/notes/notes-context';
import { SyncButton } from '@/components/notes/sync-button';
import { SyncProvider } from '@/components/notes/sync-context';
import { NoteTabsProvider } from '@/components/notes/tabs-context';
import { Alert, AlertAction, AlertDescription } from '@/components/ui/alert';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { usePersistentBoolean } from '@/hooks/use-persistent-boolean';
import { useTranslation } from '@/hooks/use-translation';

export default function NotesLayout({ children }: { children: React.ReactNode }) {
	const { t } = useTranslation();
	const [sidebarOpen, setSidebarOpen] = usePersistentBoolean(
		'hub-pessoal:notes-sidebar-open',
		true,
	);

	return (
		<NotesTreeProvider>
			<SyncProvider>
				<NoteTabsProvider>
					<TooltipProvider>
						<div className='flex h-screen'>
							{sidebarOpen && (
								<aside className='w-64 shrink-0 overflow-y-auto border-border border-r-2 p-2'>
									<NoteTree />
								</aside>
							)}

							<div className='flex flex-1 flex-col overflow-hidden'>
								<div className='flex items-center justify-between border-border border-b-2 p-2'>
									<Tooltip>
										<TooltipTrigger
											render={
												<button
													type='button'
													onClick={() => setSidebarOpen((v) => !v)}
													aria-label={sidebarOpen ? t.sidebar.collapse : t.sidebar.expand}
													className='rounded p-1.5 hover:bg-accent'
												>
													{sidebarOpen ? (
														<PanelLeftCloseIcon className='size-4' />
													) : (
														<PanelLeftIcon className='size-4' />
													)}
												</button>
											}
										/>
										<TooltipContent>
											{sidebarOpen ? t.sidebar.minimize : t.sidebar.show}
										</TooltipContent>
									</Tooltip>

									<SyncButton />
								</div>

								<NoteTabs />

								<div className='flex-1 overflow-y-auto'>{children}</div>
							</div>
						</div>

						<ErrorToast />
					</TooltipProvider>
				</NoteTabsProvider>
			</SyncProvider>
		</NotesTreeProvider>
	);
}

function ErrorToast() {
	const { error, dismissError } = useNotesTree();
	const { t } = useTranslation();

	if (!error) {
		return null;
	}

	return (
		<div className='fixed right-4 bottom-4 z-50 w-auto max-w-sm'>
			<Alert status='error' className='text-xs shadow-lg'>
				<AlertDescription>{error}</AlertDescription>
				<AlertAction>
					<button type='button' aria-label={t.common.dismiss} onClick={dismissError}>
						<XIcon className='size-3.5' />
					</button>
				</AlertAction>
			</Alert>
		</div>
	);
}
