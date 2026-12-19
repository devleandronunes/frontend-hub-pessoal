'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { type ApiStatus, AppSidebar } from '@/components/shell/app-sidebar';
import { MobileTabBar } from '@/components/shell/mobile-tab-bar';
import { Spinner } from '@/components/ui/spinner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useTranslation } from '@/hooks/use-translation';
import { clearToken, getToken } from '@/lib/auth-token';
import { getMe } from '@/services/auth-service';
import { getHealth } from '@/services/health-service';

export default function AppLayout({ children }: { children: React.ReactNode }) {
	const router = useRouter();
	const { t } = useTranslation();
	const breakpoint = useBreakpoint();
	const [authStatus, setAuthStatus] = useState<'checking' | 'ok'>('checking');
	const [username, setUsername] = useState<string | null>(null);
	const [apiStatus, setApiStatus] = useState<ApiStatus>('loading');

	useEffect(() => {
		if (!getToken()) {
			router.push('/login');
			return;
		}

		getMe()
			.then((data) => {
				setUsername(data.username);
				setAuthStatus('ok');
			})
			.catch(() => {
				clearToken();
				router.push('/login');
			});
	}, [router]);

	useEffect(() => {
		if (authStatus !== 'ok') {
			return;
		}

		getHealth()
			.then(() => setApiStatus('ok'))
			.catch(() => setApiStatus('error'));
	}, [authStatus]);

	function handleLogout() {
		clearToken();
		router.push('/login');
	}

	if (authStatus === 'checking') {
		return (
			<main className='flex min-h-screen items-center justify-center'>
				<Spinner className='size-8' aria-label={t.common.loading} />
			</main>
		);
	}

	return (
		<TooltipProvider>
			<div className='flex min-h-screen'>
				{breakpoint !== 'mobile' && (
					<AppSidebar
						username={username}
						apiStatus={apiStatus}
						onLogout={handleLogout}
						compact={breakpoint === 'tablet'}
					/>
				)}
				<div className='min-w-0 flex-1 overflow-y-auto'>{children}</div>
				{breakpoint === 'mobile' && <MobileTabBar onLogout={handleLogout} />}
			</div>
		</TooltipProvider>
	);
}
