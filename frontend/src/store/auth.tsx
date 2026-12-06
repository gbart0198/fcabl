import {
    createContext,
    createEffect,
    createSignal,
    onMount,
    useContext,
    type ParentProps,
} from 'solid-js';
import { login, register, logout, resendVerificationEmail, verifyToken } from '@/api/auth';
import type { User, LoginPayload, RegisterPayload } from '@/types';
import { setSentryUser } from '@/sentry';

interface AuthContextValue {
    user: () => User | null;
    isAuthenticated: () => boolean;
    isAdmin: () => boolean;
    isUserProfileComplete: (user: User | null) => boolean;
    isAuthLoading: () => boolean;
    login: (payload: LoginPayload) => Promise<void>;
    register: (payload: RegisterPayload) => Promise<void>;
    logout: () => Promise<void>;
    requestVerificationEmail: () => Promise<string>;
    updateUser: (updated: User) => void;
    showEmailUnverifiedToast: () => boolean;
    dismissEmailUnverifiedToast: () => void;
    showIncompleteProfileToast: () => boolean;
    dismissIncompleteProfileToast: () => void;
    requestOpenCompleteProfileModal: () => void;
    consumeOpenCompleteProfileModalRequest: () => boolean;
}

const AuthContext = createContext<AuthContextValue>();

export function AuthProvider(props: ParentProps) {
    const [user, setUser] = createSignal<User | null>(null);
    const [isAuthLoading, setIsAuthLoading] = createSignal(true);
    const [showEmailUnverifiedToast, setShowEmailUnverifiedToast] = createSignal(false);
    const [showIncompleteProfileToast, setShowIncompleteProfileToast] = createSignal(false);
    const [openCompleteProfileModalRequested, setOpenCompleteProfileModalRequested] = createSignal(false);

    // Tag Sentry events with the signed-in user's ID (never email or name).
    createEffect(() => setSentryUser(user()?.id));

    const isUserProfileComplete = (user: User | null) => {
        if (!user) return true;
        return Boolean(user.firstName?.trim() && user.lastName?.trim() && user.phoneNumber?.trim() && user.teamId != null && user.email != null);
    };

    const resolveAuthenticatedUser = async (fallbackUser: User) => {
        const verifiedUser = await verifyToken();
        return verifiedUser ?? fallbackUser;
    };

    const maybeShowUnverifiedToast = (u: User | null) => {
        if (u && u.emailVerified === false) {
            setShowEmailUnverifiedToast(true);
        }

        if (u && !isUserProfileComplete(u)) {
            setShowIncompleteProfileToast(true);
        }
    };

    onMount(async () => {
        try {
            const existing = await verifyToken();
            setUser(existing);
            maybeShowUnverifiedToast(existing);
        } finally {
            setIsAuthLoading(false);
        }
    });

    const handleLogin = async (payload: LoginPayload) => {
        if (isAuthLoading()) return;
        setIsAuthLoading(true);
        try {
            const res = await login(payload);
            const authenticatedUser = await resolveAuthenticatedUser(res.user);
            setUser(authenticatedUser);
            maybeShowUnverifiedToast(authenticatedUser);
        } finally {
            setIsAuthLoading(false);
        }
    };

    const handleRegister = async (payload: RegisterPayload) => {
        if (isAuthLoading()) return;
        setIsAuthLoading(true);
        try {
            const res = await register(payload);
            const authenticatedUser = await resolveAuthenticatedUser(res.user);
            setUser(authenticatedUser);
            maybeShowUnverifiedToast(authenticatedUser);
        } finally {
            setIsAuthLoading(false);
        }
    };

    const handleLogout = async () => {
        if (isAuthLoading()) return;
        setIsAuthLoading(true);
        try {
            await logout();
        } catch {
            // Best-effort: clear client state even if the API call fails
        } finally {
            setIsAuthLoading(false);
        }
        setUser(null);
        setShowEmailUnverifiedToast(false);
        setShowIncompleteProfileToast(false);
        setOpenCompleteProfileModalRequested(false);
    };

    const handleRequestVerificationEmail = async () => {
        const currentUser = user();

        if (!currentUser?.email) {
            throw new Error('Unable to resend verification email.');
        }

        return resendVerificationEmail({
            userId: currentUser.id,
            email: currentUser.email,
        });
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated: () => user() !== null,
                isAdmin: () => user()?.role === 'admin',
                isUserProfileComplete: isUserProfileComplete,
                isAuthLoading,
                login: handleLogin,
                register: handleRegister,
                logout: handleLogout,
                requestVerificationEmail: handleRequestVerificationEmail,
                updateUser: setUser,
                showEmailUnverifiedToast,
                dismissEmailUnverifiedToast: () => setShowEmailUnverifiedToast(false),
                showIncompleteProfileToast,
                dismissIncompleteProfileToast: () => setShowIncompleteProfileToast(false),
                requestOpenCompleteProfileModal: () => setOpenCompleteProfileModalRequested(true),
                consumeOpenCompleteProfileModalRequest: () => {
                    const requested = openCompleteProfileModalRequested();
                    if (requested) setOpenCompleteProfileModalRequested(false);
                    return requested;
                },
            }}
        >
            {props.children}
        </AuthContext.Provider>
    );
}

/**
 * Returns the auth context. Must be used inside <AuthProvider>.
 */
export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
    return ctx;
}
