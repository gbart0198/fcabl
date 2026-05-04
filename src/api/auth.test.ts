import { beforeEach, describe, expect, it, vi } from 'vitest';

const user = {
    id: 1,
    email: 'player@example.com',
    firstName: 'Test',
    lastName: 'Player',
    phoneNumber: '+12035550123',
    teamId: 7,
    jerseyNumber: 23,
    emailVerified: true,
};

beforeEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
});

describe('auth api', () => {
    it('returns the login response user payload as-is', async () => {
        vi.doMock('./client', () => ({
            apiClient: vi.fn().mockResolvedValue({
                data: {
                    user,
                },
            }),
        }));

        const { login: loginWithMock } = await import('./auth');

        await expect(loginWithMock({ email: 'player@example.com', password: 'password' })).resolves.toEqual({ user });
    });

    it('returns the register response user payload as-is', async () => {
        vi.doMock('./client', () => ({
            apiClient: vi.fn().mockResolvedValue({
                data: {
                    user,
                },
            }),
        }));

        const { register: registerWithMock } = await import('./auth');

        await expect(registerWithMock({
            email: 'player@example.com',
            password: 'password',
            firstName: 'Test',
            lastName: 'Player',
            phoneNumber: '+12035550123',
        })).resolves.toEqual({ user });
    });

    it('returns the verified session user payload', async () => {
        vi.doMock('./client', () => ({
            apiClient: vi.fn().mockResolvedValue({
                data: user,
            }),
        }));

        const { verifyToken: verifyTokenWithMock } = await import('./auth');

        await expect(verifyTokenWithMock()).resolves.toEqual(user);
    });

    it('returns null when session verification fails', async () => {
        vi.doMock('./client', () => ({
            apiClient: vi.fn().mockRejectedValue(new Error('unauthorized')),
        }));

        const { verifyToken: verifyTokenWithMock } = await import('./auth');

        await expect(verifyTokenWithMock()).resolves.toBeNull();
    });
});
