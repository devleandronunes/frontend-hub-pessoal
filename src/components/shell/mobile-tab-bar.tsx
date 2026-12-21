'use client';

import { CalendarDaysIcon, LogOutIcon, NotebookTextIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PreferencesControls } from '@/components/shell/preferences-controls';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

const tabs = [
	{ id: 'notes', href: '/notes', icon: NotebookTextIcon },
	{ id: 'calendar', href: '/calendar', icon: CalendarDaysIcon },
] as const;

export function MobileTabBar({ onLogout }: { onLogout: () => void }) {
	const { t } = useTranslation();
	const pathname = usePathname();

	return (
		<nav
			aria-label={t.sidebar.mobileNavigation}
			className='fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-between border-border border-t-2 bg-background px-2'
		>
			<div className='flex flex-1 items-center'>
				{tabs.map((tab) => {
					const active = pathname.startsWith(tab.href);

					return (
						<Link
							key={tab.id}
							href={tab.href}
							aria-current={active ? 'page' : undefined}
							className={cn(
								'flex flex-1 flex-col items-center gap-0.5 rounded py-1 text-xs',
								active && 'bg-accent font-medium',
							)}
						>
							<tab.icon className='size-5' aria-hidden='true' />
							{t.sidebar[tab.id]}
						</Link>
					);
				})}
			</div>
			<div className='flex items-center gap-1 border-border border-l-2 pl-2'>
				<PreferencesControls />
				<button
					type='button'
					onClick={onLogout}
					aria-label={t.sidebar.logOut}
					className='rounded p-1.5 hover:bg-accent'
				>
					<LogOutIcon className='size-4' />
				</button>
			</div>
		</nav>
	);
}
