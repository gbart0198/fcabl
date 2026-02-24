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

const ARTIFICIAL_DELAY_MS = 500;

export async function apiClient<T>(
    endpoint: string,
    options?: RequestInit
): Promise<T> {
    await new Promise((resolve) => setTimeout(resolve, ARTIFICIAL_DELAY_MS));

    const response = await fetch(`${API_BASE}${endpoint}`, {
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers,
        },
        ...options,
    });

    if (!response.ok) {
        const body = await response.json();
        const errorText: string = body?.error;
        throw new ApiError(response.status, capitalizeFirstLetter(errorText) || `HTTP ${response.status}`);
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
