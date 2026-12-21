'use client';

import { XIcon } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from '@/hooks/use-translation';

const DISMISS_DISTANCE = 80;

export function BottomSheet({
	open,
	title,
	onClose,
	children,
}: {
	open: boolean;
	title: string;
	onClose: () => void;
	children: ReactNode;
}) {
	const { t } = useTranslation();
	const [offset, setOffset] = useState(0);
	const startY = useRef<number | null>(null);
	const moved = useRef(false);

	useEffect(() => {
		if (!open) {
			return;
		}

		function handleKey(event: KeyboardEvent) {
			if (event.key === 'Escape') {
				onClose();
			}
		}

		window.addEventListener('keydown', handleKey);
		return () => window.removeEventListener('keydown', handleKey);
	}, [open, onClose]);

	if (!open) {
		return null;
	}

	return (
		<>
			<div aria-hidden='true' onClick={onClose} className='fixed inset-0 z-40 bg-black/50' />
			<dialog
				open
				aria-label={title}
				style={{ transform: `translateY(${offset}px)` }}
				className='fixed inset-x-0 top-auto bottom-0 z-50 m-0 flex max-h-[80dvh] w-full max-w-none flex-col rounded-t border-0 border-border border-t-2 bg-card p-0 text-card-foreground shadow-lg'
			>
				<div className='flex items-center justify-between px-4 pt-2'>
					<button
						type='button'
						aria-label={t.calendar.compact.sheetHandle}
						onClick={() => {
							if (!moved.current) {
								onClose();
							}
						}}
						onPointerDown={(event) => {
							startY.current = event.clientY;
							moved.current = false;
							event.currentTarget.setPointerCapture(event.pointerId);
						}}
						onPointerMove={(event) => {
							if (startY.current !== null) {
								const distance = event.clientY - startY.current;
								moved.current = moved.current || Math.abs(distance) > 4;
								setOffset(Math.max(0, distance));
							}
						}}
						onPointerUp={(event) => {
							const distance = startY.current === null ? 0 : event.clientY - startY.current;
							startY.current = null;
							setOffset(0);

							if (distance >= DISMISS_DISTANCE) {
								onClose();
							}
						}}
						className='mx-auto flex h-6 flex-1 cursor-grab touch-none items-center justify-center'
					>
						<span className='h-1.5 w-12 rounded-full bg-muted-foreground' />
					</button>
					<button
						type='button'
						onClick={onClose}
						aria-label={t.common.close}
						className='rounded p-1.5 hover:bg-accent'
					>
						<XIcon className='size-4' />
					</button>
				</div>
				<div className='overflow-y-auto px-4 pb-6'>{children}</div>
			</dialog>
		</>
	);
}
