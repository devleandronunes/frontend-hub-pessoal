'use client';

import { CheckIcon, ChevronRightIcon, SplitIcon, Trash2Icon } from 'lucide-react';
import { useRef, useState } from 'react';
import { TAB_GROUP_COLORS, tabGroupColor } from '@/components/notes/tab-group-colors';
import { type TabGroup, useNoteTabs } from '@/components/notes/tabs-context';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

const actionClassName =
	'flex items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-accent [&_svg]:size-4 [&_svg]:shrink-0';

// The label of a tab group. Click collapses or expands the group; right-click opens its editor.
export function TabGroupChip({ group, count }: { group: TabGroup; count: number }) {
	const { toggleGroup, updateGroup, ungroup, closeGroup } = useNoteTabs();
	const [editing, setEditing] = useState(false);
	const anchorRef = useRef<HTMLDivElement | null>(null);
	const color = tabGroupColor(group.color);

	return (
		<div
			ref={anchorRef}
			className={cn('flex shrink-0 items-center border-t-4 border-r-2 px-2', color.bar)}
		>
			<button
				type='button'
				aria-expanded={!group.collapsed}
				onClick={() => toggleGroup(group.id)}
				onContextMenu={(event) => {
					event.preventDefault();
					setEditing(true);
				}}
				className={cn(
					'flex items-center gap-1 rounded border-2 px-2 py-0.5 font-bold text-[13px] text-black',
					color.bg,
				)}
			>
				<span className='max-w-32 truncate'>{group.name || 'Unnamed'}</span>
				{group.collapsed && (
					<>
						<span className='font-medium text-xs'>{count}</span>
						<ChevronRightIcon className='size-3' />
					</>
				)}
			</button>

			<Popover open={editing} onOpenChange={setEditing}>
				<PopoverContent anchor={anchorRef}>
					<div className='flex flex-col gap-3'>
						<Input
							aria-label='Group name'
							value={group.name}
							onChange={(event) => updateGroup(group.id, { name: event.target.value })}
							onKeyDown={(event) => {
								if (event.key === 'Enter') {
									setEditing(false);
								}
							}}
						/>

						<fieldset aria-label='Group color' className='m-0 flex gap-2 border-0 p-0'>
							{TAB_GROUP_COLORS.map((option) => {
								const selected = option.id === group.color;
								return (
									<button
										key={option.id}
										type='button'
										aria-label={option.label}
										aria-pressed={selected}
										onClick={() => updateGroup(group.id, { color: option.id })}
										className={cn(
											'flex size-6 items-center justify-center rounded-full border-2 text-black',
											option.bg,
											selected && 'ring-2 ring-border ring-offset-2 ring-offset-popover',
										)}
									>
										{selected && <CheckIcon className='size-3' />}
									</button>
								);
							})}
						</fieldset>

						<div className='flex flex-col'>
							<button
								type='button'
								className={actionClassName}
								onClick={() => {
									setEditing(false);
									ungroup(group.id);
								}}
							>
								<SplitIcon /> Ungroup
							</button>
							<button
								type='button'
								className={cn(actionClassName, 'text-destructive')}
								onClick={() => {
									setEditing(false);
									closeGroup(group.id);
								}}
							>
								<Trash2Icon /> Close group
							</button>
						</div>
					</div>
				</PopoverContent>
			</Popover>
		</div>
	);
}
