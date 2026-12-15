import type { Metadata } from 'next';
import { Archivo_Black, Geist, Geist_Mono, Space_Grotesk } from 'next/font/google';
import './globals.css';
import { AppProviders } from '@/components/shell/app-providers';

const archivoBlack = Archivo_Black({
	subsets: ['latin'],
	weight: '400',
	variable: '--font-head',
});

const spaceGrotesk = Space_Grotesk({
	subsets: ['latin'],
	variable: '--font-sans',
});

const geistSans = Geist({
	variable: '--font-geist-sans',
	subsets: ['latin'],
});

const geistMono = Geist_Mono({
	variable: '--font-geist-mono',
	subsets: ['latin'],
});

export const metadata: Metadata = {
	title: 'Personal Hub',
	description: 'Personal Hub — notes, tasks and credential vault, centralized.',
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html
			lang='en-US'
			suppressHydrationWarning
			className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
		>
			<body
				className={`${archivoBlack.variable} ${spaceGrotesk.variable} flex min-h-full flex-col`}
			>
				<AppProviders>{children}</AppProviders>
			</body>
		</html>
	);
}
