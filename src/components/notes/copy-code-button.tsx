'use client';

import { CheckIcon, CopyIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useTranslation } from '@/hooks/use-translation';
import { useNotesTree } from './notes-context';

export function CopyCodeButton({ getCode }: { getCode: () => string }) {
	const { t } = useTranslation();
	const { showError } = useNotesTree();
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		if (!copied) {
			return;
		}

		const timeout = setTimeout(() => setCopied(false), 2000);
		return () => clearTimeout(timeout);
	}, [copied]);

	async function handleCopy() {
		try {
			await navigator.clipboard.writeText(getCode());
			setCopied(true);
		} catch {
			showError(t.code.copyFailed);
		}
	}

	const label = copied ? t.code.copied : t.code.copy;

	return (
		<Tooltip>
			<TooltipTrigger
				render={
					<button
						type='button'
						aria-label={label}
						onClick={handleCopy}
						className='absolute top-2 right-2 rounded border-2 border-border bg-background p-1.5 opacity-0 transition-opacity hover:bg-accent focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100'
					>
						{copied ? (
							<CheckIcon className='size-4 text-primary' />
						) : (
							<CopyIcon className='size-4' />
						)}
					</button>
				}
			/>
			<TooltipContent>{label}</TooltipContent>
		</Tooltip>
	);
}
