'use client';

import {
	CalendarDaysIcon,
	ChevronsLeftIcon,
	ChevronsRightIcon,
	HouseIcon,
	LogOutIcon,
	type LucideIcon,
	NotebookTextIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PreferencesControls } from '@/components/shell/preferences-controls';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { usePersistentBoolean } from '@/hooks/use-persistent-boolean';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import packageJson from '../../../package.json';

type Service = { id: 'notes' | 'calendar'; href: string; icon: LucideIcon };

const services: Service[] = [
	{ id: 'notes', href: '/notes', icon: NotebookTextIcon },
	{ id: 'calendar', href: '/calendar', icon: CalendarDaysIcon },
];

export type ApiStatus = 'loading' | 'ok' | 'error';

const apiStatusKeys = {
	loading: 'apiChecking',
	ok: 'apiOnline',
	error: 'apiOffline',
} as const;

const apiStatusDotClasses: Record<ApiStatus, string> = {
	loading: 'bg-muted-foreground',
	ok: 'bg-green-600',
	error: 'bg-destructive',
};

export function AppSidebar({
	username,
	apiStatus,
	onLogout,
	compact = false,
}: {
	username: string | null;
	apiStatus: ApiStatus;
	onLogout: () => void;
	compact?: boolean;
}) {
	const { t } = useTranslation();
	const pathname = usePathname();
	const [open, setOpen] = usePersistentBoolean('hub-pessoal:app-sidebar-open', true);
	const activeService = services.find((service) => pathname.startsWith(service.href));
	const apiStatusLabel = t.sidebar[apiStatusKeys[apiStatus]];

	const toggle = (
		<Tooltip>
			<TooltipTrigger
				render={
					<button
						type='button'
						onClick={() => setOpen((value) => !value)}
						aria-label={open ? t.sidebar.minimizeApp : t.sidebar.expandApp}
						className='rounded p-1.5 hover:bg-accent'
					>
						{open ? (
							<ChevronsLeftIcon className='size-4' />
						) : (
							<ChevronsRightIcon className='size-4' />
						)}
					</button>
				}
			/>
			<TooltipContent side='right'>{open ? t.sidebar.minimize : t.sidebar.expand}</TooltipContent>
		</Tooltip>
	);

	if (!open || compact) {
		return (
			<aside
				className={cn(
					'flex shrink-0 flex-col items-center justify-between border-border border-r-2 py-4',
					compact ? 'w-16' : 'w-14',
				)}
			>
				<div className='flex flex-col items-center gap-6'>
					{!compact && toggle}

					<nav className='flex flex-col items-center gap-1'>
						{activeService && <RailLink href='/' label={t.sidebar.home} icon={HouseIcon} />}
						{services.map((service) => (
							<RailLink
								key={service.id}
								href={service.href}
								label={t.sidebar[service.id]}
								icon={service.icon}
								active={service.id === activeService?.id}
							/>
						))}
					</nav>
				</div>

				<div className='flex flex-col items-center gap-3'>
					<PreferencesControls className='flex-col' />
					<Tooltip>
						<TooltipTrigger
							render={
								<span
									role='status'
									aria-label={apiStatusLabel}
									className={cn('size-2.5 rounded-full', apiStatusDotClasses[apiStatus])}
								/>
							}
						/>
						<TooltipContent side='right'>
							{apiStatusLabel} · v{packageJson.version}
						</TooltipContent>
					</Tooltip>
					<Tooltip>
						<TooltipTrigger
							render={
								<button
									type='button'
									onClick={onLogout}
									aria-label={t.sidebar.logOut}
									className='rounded p-1.5 hover:bg-accent'
								>
									<LogOutIcon className='size-4' />
								</button>
							}
						/>
						<TooltipContent side='right'>{t.sidebar.logOut}</TooltipContent>
					</Tooltip>
				</div>
			</aside>
		);
	}

	return (
		<aside className='flex w-64 shrink-0 flex-col justify-between border-border border-r-2 p-4'>
			<div className='flex flex-col gap-6'>
				<div className='flex items-start justify-between gap-2'>
					<div>
						<h1 className='font-head text-lg'>Personal Hub</h1>
						<p className='text-muted-foreground text-sm'>{t.sidebar.welcome(username ?? '')}</p>
					</div>
					{toggle}
				</div>

				<nav className='flex flex-col gap-1'>
					{activeService && (
						<Link
							href='/'
							className='flex items-center gap-2 py-1 text-muted-foreground text-sm hover:text-foreground'
						>
							← {t.sidebar.back}
						</Link>
					)}
					{services.map((service) =>
						service.id === activeService?.id ? (
							<span key={service.id} className='rounded bg-accent px-3 py-2 font-medium text-sm'>
								{t.sidebar[service.id]}
							</span>
						) : (
							<Link
								key={service.id}
								href={service.href}
								className='rounded px-3 py-2 font-medium text-sm hover:bg-accent'
							>
								{t.sidebar[service.id]}
							</Link>
						),
					)}
				</nav>
			</div>

			<div className='flex flex-col gap-1'>
				<PreferencesControls className='justify-end' />
				<Button onClick={onLogout} className='w-full'>
					{t.sidebar.logOut}
				</Button>
				<p className='text-right text-muted-foreground text-xs'>{apiStatusLabel}</p>
				<p className='text-right text-muted-foreground text-xs'>v{packageJson.version}</p>
			</div>
		</aside>
	);
}

function RailLink({
	href,
	label,
	icon: Icon,
	active = false,
}: {
	href: string;
	label: string;
	icon: LucideIcon;
	active?: boolean;
}) {
	return (
		<Tooltip>
			<TooltipTrigger
				render={
					<Link
						href={href}
						aria-label={label}
						aria-current={active ? 'page' : undefined}
						className={cn('rounded p-2 hover:bg-accent', active && 'bg-accent')}
					/>
				}
			>
				<Icon className='size-4' />
			</TooltipTrigger>
			<TooltipContent side='right'>{label}</TooltipContent>
		</Tooltip>
	);
}
