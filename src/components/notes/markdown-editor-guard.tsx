'use client';

import { type ReactNode, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useTranslation } from '@/hooks/use-translation';
import { findUnsupportedMarkdown } from '@/lib/markdown-compat';

export function MarkdownEditorGuard({
	value,
	editor,
	fallback,
}: {
	value: string;
	editor: ReactNode;
	fallback: ReactNode;
}) {
	const { t } = useTranslation();
	const [unsupported] = useState(() => findUnsupportedMarkdown(value));

	if (unsupported.length === 0) {
		return editor;
	}

	return (
		<div className='flex min-h-full flex-col gap-3'>
			<Alert>
				<AlertDescription>
					{t.notes.unsupported(
						unsupported.map((item) => t.notes.unsupportedItems[item]).join(', '),
					)}
				</AlertDescription>
			</Alert>
			<div className='flex-1'>{fallback}</div>
		</div>
	);
}
