import axios, { isAxiosError } from 'axios';
import { getToken } from '@/lib/auth-token';
import { type ApiErrorCode, getMessages } from '@/lib/i18n';

type ProblemBody = {
	code?: ApiErrorCode;
};

export class ApiError extends Error {
	status: number | null;
	code: ApiErrorCode | undefined;

	constructor(message: string, status: number | null, code?: ApiErrorCode) {
		super(message);
		this.name = 'ApiError';
		this.status = status;
		this.code = code;
	}
}

export const apiClient = axios.create({
	baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080',
});

apiClient.interceptors.request.use((config) => {
	const token = getToken();
	if (token) {
		config.headers.Authorization = `Bearer ${token}`;
	}
	return config;
});

apiClient.interceptors.response.use(
	(response) => response,
	(error: unknown) => Promise.reject(toApiError(error)),
);

// A API responde em pt-BR e o texto dela nunca vai para a tela: a mensagem sai das traduções, pelo
// `code` ou pelo status.
export function translateProblem(body: ProblemBody | null | undefined) {
	return body?.code ? getMessages().apiErrors[body.code] : undefined;
}

function toApiError(error: unknown) {
	if (!isAxiosError(error) || axios.isCancel(error)) {
		return error;
	}

	if (!error.response) {
		return new ApiError(getMessages().errors.offline, null);
	}

	const { status, data } = error.response;

	if (status === 401) {
		return new ApiError(getMessages().errors.sessionExpired, status);
	}

	if (status === 403) {
		return new ApiError(getMessages().errors.blocked, status);
	}

	if (status === 404) {
		return new ApiError(getMessages().errors.gone, status);
	}

	const body: ProblemBody | null =
		typeof data === 'object' && data !== null && !(data instanceof Blob) ? data : null;

	return new ApiError(
		translateProblem(body) ?? getMessages().errors.requestFailed(status),
		status,
		body?.code,
	);
}
