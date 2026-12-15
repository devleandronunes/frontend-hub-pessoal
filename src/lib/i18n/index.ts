import { EN_US, type Messages } from './en-us';
import { PT_BR } from './pt-br';

export type { ApiErrorCode, Messages } from './en-us';

export type Locale = 'en-US' | 'pt-BR';

export const DEFAULT_LOCALE: Locale = 'en-US';

const STORAGE_KEY = 'hub-pessoal:locale';
const MESSAGES: Record<Locale, Messages> = { 'en-US': EN_US, 'pt-BR': PT_BR };

const listeners = new Set<() => void>();
let currentLocale: Locale | null = null;

function readStoredLocale(): Locale {
	try {
		const stored = window.localStorage.getItem(STORAGE_KEY);
		return stored === 'pt-BR' ? stored : DEFAULT_LOCALE;
	} catch {
		return DEFAULT_LOCALE;
	}
}

export function getLocale(): Locale {
	if (typeof window === 'undefined') {
		return DEFAULT_LOCALE;
	}

	currentLocale ??= readStoredLocale();
	return currentLocale;
}

export function setLocale(locale: Locale) {
	currentLocale = locale;
	try {
		window.localStorage.setItem(STORAGE_KEY, locale);
	} catch {}
	for (const listener of listeners) {
		listener();
	}
}

export function subscribeLocale(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

// Também serve para o código fora do React (cliente HTTP e serviços).
export function getMessages(locale: Locale = getLocale()) {
	return MESSAGES[locale];
}
