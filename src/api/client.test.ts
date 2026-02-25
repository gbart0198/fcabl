import { describe, it, expect, vi, beforeEach } from 'vitest';

// Re-imported fresh each test so module-level isRefreshing/refreshPromise are reset.
let apiClient: <T>(endpoint: string, options?: RequestInit) => Promise<T>;

beforeEach(async () => {
    vi.resetModules();
    ({ apiClient } = await import('./client'));
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function mockResponse(
    status: number,
    body?: unknown,
    headers?: Record<string, string>
): Response {
    const bodyStr = body !== undefined ? JSON.stringify(body) : '';
    return new Response(bodyStr || null, {
        status,
        headers: {
            'Content-Type': 'application/json',
            ...headers,
        },
    });
}

function okJson(body: unknown): Response {
    return mockResponse(200, body);
}

function unauthorizedResponse(errorMsg = 'unauthorized'): Response {
    return mockResponse(401, { error: errorMsg });
}

function refreshOk(): Response {
    return mockResponse(200, { ok: true });
}

function refreshFail(): Response {
    return mockResponse(401, { error: 'refresh failed' });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('apiClient', () => {
    it('returns parsed JSON on a successful request', async () => {
        const data = { id: 1, name: 'Test' };
        vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(okJson(data)));

        const result = await apiClient<typeof data>('/some-endpoint');

        expect(result).toEqual(data);
    });

    it('throws ApiError without calling refresh on non-401 errors', async () => {
        const fetchMock = vi.fn().mockResolvedValueOnce(mockResponse(403, { error: 'forbidden' }));
        vi.stubGlobal('fetch', fetchMock);

        await expect(apiClient('/some-endpoint')).rejects.toMatchObject({
            name: 'ApiError',
            status: 403,
            message: 'Forbidden',
        });

        // Refresh endpoint should never be called.
        const urls = fetchMock.mock.calls.map((c) => c[0] as string);
        expect(urls.some((u) => u.includes('/auth/refresh'))).toBe(false);
    });

    it('calls the refresh endpoint when a request returns 401', async () => {
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(unauthorizedResponse())  // initial request → 401
            .mockResolvedValueOnce(refreshOk())              // POST /auth/refresh → 200
            .mockResolvedValueOnce(okJson({ ok: true }));    // retry → 200

        vi.stubGlobal('fetch', fetchMock);

        await apiClient('/protected');

        const urls = fetchMock.mock.calls.map((c) => c[0] as string);
        expect(urls).toContain('/api/auth/refresh');
    });

    it('retries the original request after a successful token refresh and returns its data', async () => {
        const retryData = { id: 42 };
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(unauthorizedResponse())
            .mockResolvedValueOnce(refreshOk())
            .mockResolvedValueOnce(okJson(retryData));

        vi.stubGlobal('fetch', fetchMock);

        const result = await apiClient<typeof retryData>('/protected');

        // The original endpoint should have been fetched twice (initial + retry).
        const protectedCalls = fetchMock.mock.calls.filter((c) => (c[0] as string) === '/api/protected');
        expect(protectedCalls).toHaveLength(2);

        expect(result).toEqual(retryData);
    });

    it('throws the original 401 ApiError when the token refresh fails, without retrying', async () => {
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(unauthorizedResponse('token expired'))
            .mockResolvedValueOnce(refreshFail());

        vi.stubGlobal('fetch', fetchMock);

        await expect(apiClient('/protected')).rejects.toMatchObject({
            name: 'ApiError',
            status: 401,
            message: 'Token expired',
        });

        // The original endpoint should only have been fetched once — no retry.
        const protectedCalls = fetchMock.mock.calls.filter((c) => (c[0] as string) === '/api/protected');
        expect(protectedCalls).toHaveLength(1);
    });

    it('does not attempt to refresh when the /auth/refresh endpoint itself returns 401', async () => {
        const fetchMock = vi.fn().mockResolvedValue(unauthorizedResponse());
        vi.stubGlobal('fetch', fetchMock);

        await expect(apiClient('/auth/refresh', { method: 'POST' })).rejects.toMatchObject({
            name: 'ApiError',
            status: 401,
        });

        // fetch should only have been called once — no recursive refresh.
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('issues only one refresh request when concurrent calls all receive a 401', async () => {
        // Simulate the refresh taking a tick so both requests are in-flight simultaneously.
        let resolveRefresh!: () => void;
        const refreshHeld = new Promise<void>((res) => { resolveRefresh = res; });

        const fetchMock = vi.fn().mockImplementation((url: string) => {
            if (url === '/api/auth/refresh') {
                return refreshHeld.then(() => refreshOk());
            }
            // Both protected calls start with a 401.
            return Promise.resolve(unauthorizedResponse());
        });

        vi.stubGlobal('fetch', fetchMock);

        // Fire both requests before awaiting either.
        const p1 = apiClient('/protected');
        const p2 = apiClient('/protected');

        // Let the refresh resolve now — both pending requests should share it.
        resolveRefresh();

        // Drain microtasks so retries can be queued.
        await Promise.allSettled([p1, p2]);

        const refreshCalls = fetchMock.mock.calls.filter((c) => (c[0] as string) === '/api/auth/refresh');
        expect(refreshCalls).toHaveLength(1);
    });

    it('all concurrent 401 requests retry and resolve after a single successful refresh', async () => {
        let resolveRefresh!: () => void;
        const refreshHeld = new Promise<void>((res) => { resolveRefresh = res; });

        let protectedCallCount = 0;
        const fetchMock = vi.fn().mockImplementation((url: string) => {
            if (url === '/api/auth/refresh') {
                return refreshHeld.then(() => refreshOk());
            }
            protectedCallCount++;
            // First two calls (the initial ones) return 401; subsequent calls (retries) succeed.
            if (protectedCallCount <= 2) {
                return Promise.resolve(unauthorizedResponse());
            }
            return Promise.resolve(okJson({ ok: true }));
        });

        vi.stubGlobal('fetch', fetchMock);

        const p1 = apiClient('/protected');
        const p2 = apiClient('/protected');

        resolveRefresh();

        const [r1, r2] = await Promise.all([p1, p2]);

        expect(r1).toEqual({ ok: true });
        expect(r2).toEqual({ ok: true });
    });

    it('all concurrent 401 requests reject when the single refresh attempt fails', async () => {
        let resolveRefresh!: () => void;
        const refreshHeld = new Promise<void>((res) => { resolveRefresh = res; });

        const fetchMock = vi.fn().mockImplementation((url: string) => {
            if (url === '/api/auth/refresh') {
                return refreshHeld.then(() => refreshFail());
            }
            return Promise.resolve(unauthorizedResponse());
        });

        vi.stubGlobal('fetch', fetchMock);

        const p1 = apiClient('/protected');
        const p2 = apiClient('/protected');

        resolveRefresh();

        const [r1, r2] = await Promise.allSettled([p1, p2]);

        expect(r1.status).toBe('rejected');
        expect(r2.status).toBe('rejected');

        expect((r1 as PromiseRejectedResult).reason).toMatchObject({ name: 'ApiError', status: 401 });
        expect((r2 as PromiseRejectedResult).reason).toMatchObject({ name: 'ApiError', status: 401 });
    });

    it('returns undefined for a 204 No Content response', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response(null, { status: 204 })));

        const result = await apiClient('/some-endpoint');

        expect(result).toBeUndefined();
    });

    it('returns undefined for a response with content-length: 0', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValueOnce(new Response('', { status: 200, headers: { 'content-length': '0' } }))
        );

        const result = await apiClient('/some-endpoint');

        expect(result).toBeUndefined();
    });

    it('returns undefined for a 204 response after a successful token refresh', async () => {
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(unauthorizedResponse())
            .mockResolvedValueOnce(refreshOk())
            .mockResolvedValueOnce(new Response(null, { status: 204 }));

        vi.stubGlobal('fetch', fetchMock);

        const result = await apiClient('/protected');

        expect(result).toBeUndefined();
    });

    it('falls back to "HTTP {status}" when the error body has no message', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(mockResponse(500, {})));

        await expect(apiClient('/some-endpoint')).rejects.toMatchObject({
            name: 'ApiError',
            status: 500,
            message: 'HTTP 500',
        });
    });
});
