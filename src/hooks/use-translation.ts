'use client';

import { useSyncExternalStore } from 'react';
import { DEFAULT_LOCALE, getLocale, getMessages, setLocale, subscribeLocale } from '@/lib/i18n';

export function useTranslation() {
	const locale = useSyncExternalStore(subscribeLocale, getLocale, () => DEFAULT_LOCALE);

	return { locale, t: getMessages(locale), setLocale };
}
