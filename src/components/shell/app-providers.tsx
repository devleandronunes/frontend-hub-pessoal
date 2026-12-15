'use client';

import { ThemeProvider } from 'next-themes';
import { type ReactNode, useEffect } from 'react';
import { useTranslation } from '@/hooks/use-translation';

export function AppProviders({ children }: { children: ReactNode }) {
	const { locale } = useTranslation();

	useEffect(() => {
		document.documentElement.lang = locale;
	}, [locale]);

	return (
		<ThemeProvider
			attribute='class'
			defaultTheme='dark'
			enableSystem={false}
			disableTransitionOnChange
			storageKey='hub-pessoal:theme'
		>
			{children}
		</ThemeProvider>
	);
}
