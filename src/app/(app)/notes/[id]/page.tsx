'use client';

import { ChevronDownIcon, CopyIcon, DownloadIcon, PinIcon } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { MarkdownEditorGuard } from '@/components/notes/markdown-editor-guard';
import { MarkdownPre } from '@/components/notes/markdown-pre';
import { useNotesTree } from '@/components/notes/notes-context';
import { useSync } from '@/components/notes/sync-context';
import { useNoteTabs } from '@/components/notes/tabs-context';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useMarkdownKeys } from '@/hooks/use-markdown-keys';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { useTranslation } from '@/hooks/use-translation';
import { getErrorMessage } from '@/lib/error-message';
import { getMessages } from '@/lib/i18n';
import { flushSave, scheduleSave } from '@/lib/note-saves';
import {
	duplicateNote,
	exportNote,
	getNote,
	type Note,
	togglePin,
	updateNote,
} from '@/services/notes-service';

const MarkdownEditor = dynamic(
	() => import('@/components/notes/markdown-editor').then((module) => module.MarkdownEditor),
	{ ssr: false, loading: () => <EditorLoading /> },
);

function EditorLoading() {
	const { t } = useTranslation();

	return <Spinner className='size-6' aria-label={t.common.loading} />;
}

type SaveStatus = 'idle' | 'saving' | 'saved';

type EditorKind = 'text' | 'markdown';

function parseEditorKind(value: unknown): EditorKind | null {
	return value === 'text' || value === 'markdown' ? value : null;
}

export default function NoteEditorPage() {
	const params = useParams<{ id: string }>();
	return <NoteEditor key={params.id} id={params.id} />;
}

function NoteEditor({ id }: { id: string }) {
	const router = useRouter();
	const { t } = useTranslation();
	const { refreshTree, showError } = useNotesTree();
	const { refreshStatus } = useSync();
	const { pinTab } = useNoteTabs();
	const markdownKeys = useMarkdownKeys();

	const [note, setNote] = useState<Note | null>(null);
	const [loading, setLoading] = useState(true);
	const [mode, setMode] = useState<'preview' | 'editor'>('preview');
	const [editorKind, setEditorKind] = usePersistentState<EditorKind>(
		'hub-pessoal:notes-editor-kind',
		'text',
		parseEditorKind,
	);
	const [content, setContent] = useState('');
	const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');

	useEffect(() => {
		flushSave(id)
			.then(() => getNote(id))
			.then((data) => {
				setNote(data);
				setContent(data.content);
			})
			.catch((error) => showError(getErrorMessage(error, getMessages().notes.openFailed)))
			.finally(() => setLoading(false));

		return () => {
			void flushSave(id);
		};
	}, [id, showError]);

	function handleContentChange(value: string) {
		pinTab(id);
		setContent(value);
		setSaveStatus('saving');

		if (!note) {
			return;
		}

		const save = async () => {
			try {
				const updated = await updateNote(note.id, note.title, value, note.tags);
				setNote(updated);
				setSaveStatus('saved');
				void refreshStatus();
			} catch (error) {
				setSaveStatus('idle');
				showError(getErrorMessage(error, t.notes.saveFailed));
			}
		};

		scheduleSave(id, save, 800);
	}

	async function handleTogglePin() {
		if (!note) {
			return;
		}
		try {
			const updated = await togglePin(note.id);
			setNote(updated);
			await refreshTree();
			void refreshStatus();
		} catch (error) {
			showError(getErrorMessage(error, t.notes.pinFailed));
		}
	}

	async function handleDuplicate() {
		if (!note) {
			return;
		}
		try {
			const copy = await duplicateNote(note.id);
			await refreshTree();
			pinTab(copy.id);
			void refreshStatus();
			router.push(`/notes/${copy.id}`);
		} catch (error) {
			showError(getErrorMessage(error, t.notes.duplicateFailed));
		}
	}

	async function handleExport() {
		if (!note) {
			return;
		}
		try {
			await exportNote(note.id, note.title);
		} catch (error) {
			showError(getErrorMessage(error, t.notes.exportFailed));
		}
	}

	if (loading) {
		return (
			<div className='flex h-full items-center justify-center'>
				<Spinner className='size-8' aria-label={t.common.loading} />
			</div>
		);
	}

	if (!note) {
		return <div className='p-6 text-muted-foreground text-sm'>{t.notes.notFound}</div>;
	}

	const textEditor = (
		<Textarea
			value={content}
			onChange={(e) => handleContentChange(e.target.value)}
			onKeyDown={markdownKeys.onKeyDown}
			onBlur={markdownKeys.onBlur}
			className='min-h-full font-mono'
			placeholder={t.notes.placeholder}
		/>
	);

	return (
		<div className='flex h-full flex-col'>
			<div className='flex items-center justify-between border-border border-b-2 p-2'>
				<div className='flex items-center gap-1'>
					<Button
						size='sm'
						variant={mode === 'preview' ? 'default' : 'outline'}
						onClick={() => setMode('preview')}
					>
						{t.notes.preview}
					</Button>
					<div className='flex'>
						<Button
							size='sm'
							variant={mode === 'editor' ? 'default' : 'outline'}
							className='rounded-r-none'
							onClick={() => setMode('editor')}
						>
							{t.notes.editor}
						</Button>
						<DropdownMenu>
							<DropdownMenuTrigger
								render={
									<Button
										size='icon-sm'
										variant={mode === 'editor' ? 'default' : 'outline'}
										aria-label={t.notes.editMode}
										className='rounded-l-none border-l-0'
									/>
								}
							>
								<ChevronDownIcon />
							</DropdownMenuTrigger>
							<DropdownMenuContent align='start'>
								<DropdownMenuRadioGroup
									value={editorKind}
									onValueChange={(value) => {
										const kind = parseEditorKind(value);
										if (kind) {
											setEditorKind(kind);
											setMode('editor');
										}
									}}
								>
									<DropdownMenuRadioItem value='text' closeOnClick>
										{t.notes.textEditor}
									</DropdownMenuRadioItem>
									<DropdownMenuRadioItem value='markdown' closeOnClick>
										{t.notes.markdownEditor}
									</DropdownMenuRadioItem>
								</DropdownMenuRadioGroup>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
					<span className='ml-2 text-muted-foreground text-xs'>
						{saveStatus === 'saving' && t.notes.saving}
						{saveStatus === 'saved' && t.notes.saved}
					</span>
				</div>

				<div className='flex gap-1'>
					<Tooltip>
						<TooltipTrigger
							render={
								<Button
									size='icon-sm'
									variant='ghost'
									aria-label={note.isPinned ? t.notes.unpin : t.notes.pin}
									onClick={handleTogglePin}
								>
									<PinIcon className={note.isPinned ? 'fill-primary text-primary' : ''} />
								</Button>
							}
						/>
						<TooltipContent>{note.isPinned ? t.notes.unpin : t.notes.pin}</TooltipContent>
					</Tooltip>
					<Tooltip>
						<TooltipTrigger
							render={
								<Button
									size='icon-sm'
									variant='ghost'
									aria-label={t.notes.duplicate}
									onClick={handleDuplicate}
								>
									<CopyIcon />
								</Button>
							}
						/>
						<TooltipContent>{t.notes.duplicate}</TooltipContent>
					</Tooltip>
					<Tooltip>
						<TooltipTrigger
							render={
								<Button
									size='icon-sm'
									variant='ghost'
									aria-label={t.notes.exportMarkdown}
									onClick={handleExport}
								>
									<DownloadIcon />
								</Button>
							}
						/>
						<TooltipContent>{t.notes.exportMarkdown}</TooltipContent>
					</Tooltip>
				</div>
			</div>

			<div className='flex-1 overflow-y-auto p-6'>
				{mode === 'editor' && editorKind === 'markdown' ? (
					<MarkdownEditorGuard
						value={content}
						editor={<MarkdownEditor value={content} onChange={handleContentChange} />}
						fallback={textEditor}
					/>
				) : mode === 'editor' ? (
					textEditor
				) : (
					<div className='prose max-w-none'>
						<ReactMarkdown
							remarkPlugins={[remarkGfm]}
							components={{ pre: ({ node: _node, ...props }) => <MarkdownPre {...props} /> }}
						>
							{content}
						</ReactMarkdown>
					</div>
				)}
			</div>
		</div>
	);
}
