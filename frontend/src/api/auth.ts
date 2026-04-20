import { apiClient } from './client';
import type { LoginPayload, RegisterPayload, User } from '@/types';

interface LoginRegisterResponse {
    data: {
        user: User;
    };
}

interface VerifyResponse {
    data: User;
}

interface VerifyEmailTokenResponse {
    data: {
        message: string;
    };
}

interface ResendVerificationResponse {
    data: {
        message: string;
    };
}

interface ResendVerificationPayload {
    userId: number;
    email: string;
}

interface PasswordResetRequestPayload {
    email: string;
}

interface PasswordResetConfirmPayload {
    token: string;
    password: string;
}

export interface AuthResponse {
    user: User;
}

/**
 * Logs in a user with email and password.
 * The backend sets an HTTP-only JWT cookie on success.
 */
export async function login(payload: LoginPayload): Promise<AuthResponse> {
    const res = await apiClient<LoginRegisterResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    return { user: res.data.user };
}

/**
 * Registers a new user.
 * The backend sets an HTTP-only JWT cookie on success.
 */
export async function register(payload: RegisterPayload): Promise<AuthResponse> {
    const res = await apiClient<LoginRegisterResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    return { user: res.data.user };
}

/**
 * Verifies the current session cookie and returns the authenticated user.
 * Returns null if no valid session exists.
 */
export async function verifyToken(): Promise<User | null> {
    try {
        const res = await apiClient<VerifyResponse>('/auth/verify', {
            method: 'POST',
        });
        return res.data;
    } catch {
        return null;
    }
}

/**
 * Logs out the current user by clearing the session cookie on the backend.
 */
export function logout(): Promise<void> {
    return apiClient<void>('/auth/logout', {
        method: 'POST',
    });
}

export async function verifyEmailToken(token: string): Promise<string> {
    const res = await apiClient<VerifyEmailTokenResponse>('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ token }),
    });
    return res.data.message;
}

export async function resendVerificationEmail(payload: ResendVerificationPayload): Promise<string> {
    const res = await apiClient<ResendVerificationResponse>('/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    return res.data.message;
}

export function requestPasswordReset(payload: PasswordResetRequestPayload): Promise<void> {
    return apiClient<void>('/auth/password-reset/request', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
}

export function confirmPasswordReset(payload: PasswordResetConfirmPayload): Promise<void> {
    return apiClient<void>('/auth/password-reset/confirm', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
}
