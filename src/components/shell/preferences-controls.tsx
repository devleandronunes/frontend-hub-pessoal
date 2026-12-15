'use client';

import { MoonIcon, SunIcon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

const subscribeNothing = () => () => {};

export function PreferencesControls({ className }: { className?: string }) {
	const { locale, t, setLocale } = useTranslation();
	const { resolvedTheme, setTheme } = useTheme();
	// O tema salvo só existe no navegador: até hidratar, o rótulo é o do tema padrão (escuro).
	const hydrated = useSyncExternalStore(
		subscribeNothing,
		() => true,
		() => false,
	);
	const isLight = hydrated && resolvedTheme === 'light';
	const themeLabel = isLight ? t.preferences.switchToDark : t.preferences.switchToLight;

	return (
		<div className={cn('flex items-center gap-1', className)}>
			<button
				type='button'
				aria-label={themeLabel}
				title={themeLabel}
				onClick={() => setTheme(isLight ? 'dark' : 'light')}
				className='rounded p-1.5 hover:bg-accent'
			>
				<SunIcon className='hidden size-4 dark:block' />
				<MoonIcon className='size-4 dark:hidden' />
			</button>
			<button
				type='button'
				aria-label={t.preferences.switchLanguage}
				title={t.preferences.switchLanguage}
				onClick={() => setLocale(locale === 'en-US' ? 'pt-BR' : 'en-US')}
				className='rounded p-1.5 font-bold text-xs hover:bg-accent'
			>
				{t.preferences.languageCode}
			</button>
		</div>
	);
}
