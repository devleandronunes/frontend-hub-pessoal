'use client';

import { HistoryIcon, RefreshCwIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useTranslation } from '@/hooks/use-translation';
import { getErrorMessage } from '@/lib/error-message';
import { cn } from '@/lib/utils';
import {
	type ApplySyncResult,
	applySync,
	previewSync,
	type SyncPlan,
	type SyncState,
} from '@/services/sync-service';
import { useNotesTree } from './notes-context';
import { useSync } from './sync-context';

const STATE_CLASS: Record<SyncState, string> = {
	Clean: '',
	LocalChanges: 'border-yellow-900 bg-yellow-300 text-yellow-900 hover:bg-yellow-300',
	RemoteChanges: 'border-red-900 bg-red-300 text-red-900 hover:bg-red-300',
	Diverged: 'border-red-900 bg-red-300 text-red-900 hover:bg-red-300',
};

const JUST_SYNCED_CLASS = 'border-green-900 bg-green-300 text-green-900 hover:bg-green-300';

export function SyncButton() {
	const { t } = useTranslation();
	const { status, justSynced, refreshStatus } = useSync();
	const { showError } = useNotesTree();
	const [open, setOpen] = useState(false);
	const [plan, setPlan] = useState<SyncPlan | null>(null);
	const [loadingPlan, setLoadingPlan] = useState(false);
	const [applying, setApplying] = useState(false);

	async function loadPlan() {
		setLoadingPlan(true);
		try {
			const data = await previewSync();
			setPlan(data);
		} catch {
			showError(t.sync.unreachable);
			setOpen(false);
		} finally {
			setLoadingPlan(false);
		}
	}

	function handleOpen() {
		setOpen(true);
		setPlan(null);
		void loadPlan();
	}

	async function handleConfirm() {
		if (!plan) {
			return;
		}

		setApplying(true);
		let result: ApplySyncResult;
		try {
			result = await applySync(plan.fingerprint);
		} catch (error) {
			setApplying(false);
			setOpen(false);
			showError(getErrorMessage(error, t.sync.failed));
			return;
		}
		setApplying(false);

		switch (result.kind) {
			case 'success':
			case 'nothingToDo':
				setOpen(false);
				await refreshStatus({ justSynced: true });
				break;
			case 'planExpired':
				showError(t.sync.planExpired);
				await loadPlan();
				break;
			case 'conflict':
				setOpen(false);
				showError(t.sync.conflict);
				break;
			case 'gitFailure':
				setOpen(false);
				showError(result.detail || t.sync.failed);
				break;
		}
	}

	const state = justSynced ? null : (status?.state ?? 'Clean');
	const buttonClass = justSynced ? JUST_SYNCED_CLASS : state ? STATE_CLASS[state] : '';
	const label = justSynced ? t.sync.synced : status ? t.sync.states[status.state] : t.sync.button;

	return (
		<>
			<div className='flex items-center gap-1'>
				<Tooltip>
					<TooltipTrigger
						render={
							<Button
								size='sm'
								variant='outline'
								onClick={handleOpen}
								className={cn('gap-1.5', buttonClass)}
							>
								<RefreshCwIcon className={cn('size-3.5', applying && 'animate-spin')} />
								{label}
							</Button>
						}
					/>
					<TooltipContent>
						{status?.state === 'RemoteChanges' || status?.state === 'Diverged'
							? t.sync.commitsToPull(status.incomingCommits)
							: status?.state === 'LocalChanges'
								? t.sync.filesToPush(status.localChanges)
								: t.sync.inSync}
					</TooltipContent>
				</Tooltip>

				<Tooltip>
					<TooltipTrigger
						render={
							<Link
								href='/notes/history'
								aria-label={t.sync.history}
								className='rounded p-1.5 hover:bg-accent'
							>
								<HistoryIcon className='size-4' />
							</Link>
						}
					/>
					<TooltipContent>{t.sync.history}</TooltipContent>
				</Tooltip>
			</div>

			<AlertDialog open={open} onOpenChange={setOpen}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>{t.sync.dialogTitle}</AlertDialogTitle>
						<AlertDialogDescription>
							{loadingPlan || !plan
								? t.sync.loadingPlan
								: plan.state === 'Clean'
									? t.sync.nothingToSync
									: t.sync.planSummary(plan.filesChanged, plan.insertions, plan.deletions)}
						</AlertDialogDescription>
					</AlertDialogHeader>

					{plan && !loadingPlan && (
						<div className='max-h-64 space-y-3 overflow-y-auto text-sm'>
							<div>
								<p className='mb-1 font-medium'>{t.sync.commands}</p>
								<pre className='whitespace-pre-wrap rounded border-2 bg-muted p-2 text-xs'>
									{plan.commands.join('\n')}
								</pre>
							</div>

							{plan.commitMessage && (
								<div>
									<p className='mb-1 font-medium'>{t.sync.commitMessage}</p>
									<pre className='whitespace-pre-wrap rounded border-2 bg-muted p-2 text-xs'>
										{plan.commitMessage}
									</pre>
								</div>
							)}

							{plan.changes.length > 0 && (
								<div>
									<p className='mb-1 font-medium'>{t.sync.files}</p>
									<ul className='space-y-0.5'>
										{plan.changes.map((change) => (
											<li key={change.path} className='flex justify-between gap-2 text-xs'>
												<span className='truncate'>{change.path}</span>
												<span className='shrink-0 text-muted-foreground'>
													{t.sync.changeTypes[change.changeType]} +{change.insertions}/-
													{change.deletions}
												</span>
											</li>
										))}
									</ul>
								</div>
							)}
						</div>
					)}

					<AlertDialogFooter>
						<AlertDialogCancel disabled={applying}>{t.common.cancel}</AlertDialogCancel>
						<AlertDialogAction
							onClick={handleConfirm}
							disabled={loadingPlan || applying || !plan || plan.state === 'Clean'}
						>
							{applying ? t.sync.syncing : t.sync.confirm}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
