import { execFileSync } from 'node:child_process';
import path from 'node:path';
import dotenv from 'dotenv';

const LOCAL_HOSTS = ['localhost', '127.0.0.1'];

export default function globalSetup() {
	if (process.env.E2E_KEEP_DATA === '1') {
		return;
	}

	dotenv.config({ path: path.resolve(__dirname, '../../.env.local'), quiet: true });
	dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

	const apiUrl = new URL(process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080');
	const container = process.env.E2E_DB_CONTAINER ?? 'personal-hub-db';
	const user = process.env.E2E_DB_USER ?? 'personalhub';
	const database = process.env.E2E_DB_NAME ?? 'personalhub_dev';

	if (!LOCAL_HOSTS.includes(apiUrl.hostname)) {
		throw new Error(`Os dados não serão apagados: a API em ${apiUrl.origin} não é local.`);
	}

	if (!database.endsWith('_dev')) {
		throw new Error(`Os dados não serão apagados: "${database}" não é um banco de dev.`);
	}

	try {
		execFileSync(
			'docker',
			[
				'exec',
				container,
				'psql',
				'-U',
				user,
				'-d',
				database,
				'-v',
				'ON_ERROR_STOP=1',
				'-c',
				'TRUNCATE TABLE "Notes", "NoteFolders" RESTART IDENTITY CASCADE',
			],
			{ stdio: 'pipe' },
		);
	} catch (error) {
		throw new Error(
			`Não foi possível limpar o banco de dev. O Docker está rodando e o container "${container}" está de pé?`,
			{ cause: error },
		);
	}
}
