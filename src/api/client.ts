const API_BASE = '/api';

export class ApiError extends Error {
    constructor(
        public status: number,
        message: string
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

let isRefreshing = false;
let refreshPromise: Promise<void> | null = null;

async function refreshAccessToken(): Promise<void> {
    const response = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
        },
    });

    if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        const errorText: string = body?.error;
        throw new ApiError(response.status, capitalizeFirstLetter(errorText) || `HTTP ${response.status}`);
    }
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
    const body = await response.json().catch(() => ({}));
    const errorText: string = body?.error;
    return new ApiError(response.status, capitalizeFirstLetter(errorText) || `HTTP ${response.status}`);
}

function buildFetchOptions(options?: RequestInit): RequestInit {
    return {
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers,
        },
        ...options,
    };
}

export async function apiClient<T>(
    endpoint: string,
    options?: RequestInit
): Promise<T> {
    const response = await fetch(`${API_BASE}${endpoint}`, buildFetchOptions(options));

    if ((response.status === 401 || response.status === 403) && endpoint !== '/auth/refresh') {
        if (!isRefreshing) {
            isRefreshing = true;
            refreshPromise = refreshAccessToken().finally(() => {
                isRefreshing = false;
                refreshPromise = null;
            });
        }

        try {
            await refreshPromise;
        } catch {
            throw await parseErrorResponse(response);
        }

        const retryResponse = await fetch(`${API_BASE}${endpoint}`, buildFetchOptions(options));

        if (!retryResponse.ok) {
            throw await parseErrorResponse(retryResponse);
        }

        if (retryResponse.status === 204 || retryResponse.headers.get('content-length') === '0') {
            return undefined as T;
        }

        return retryResponse.json();
    }

    if (!response.ok) {
        throw await parseErrorResponse(response);
    }

    if (response.status === 204 || response.headers.get('content-length') === '0') {
        return undefined as T;
    }

    return response.json();
}

function capitalizeFirstLetter(str: string): string {
    if (!str) return str;
    return str.charAt(0).toUpperCase() + str.slice(1);
}
