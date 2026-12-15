import axios, { isAxiosError } from 'axios';
import { getToken } from '@/lib/auth-token';
import { type ApiErrorCode, getMessages } from '@/lib/i18n';

type ProblemBody = {
	title?: string;
	detail?: string;
	errors?: Record<string, string[]>;
	code?: ApiErrorCode;
};

export class ApiError extends Error {
	status: number | null;

	constructor(message: string, status: number | null) {
		super(message);
		this.name = 'ApiError';
		this.status = status;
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

// A API responde em en-US; o `code` é o que permite mostrar a mensagem no idioma escolhido.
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
	const firstValidationError = body?.errors ? Object.values(body.errors).flat()[0] : undefined;

	return new ApiError(
		translateProblem(body) ??
			body?.detail ??
			firstValidationError ??
			body?.title ??
			getMessages().errors.requestFailed(status),
		status,
	);
}
