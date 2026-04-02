import {
    createContext,
    createSignal,
    onMount,
    useContext,
    type ParentProps,
} from 'solid-js';
import { login, register, logout, verifyToken } from '@/api/auth';
import type { User, LoginPayload, RegisterPayload } from '@/types';

interface AuthContextValue {
    user: () => User | null;
    isAuthenticated: () => boolean;
    isAdmin: () => boolean;
    isUserProfileComplete: (user: User | null) => boolean;
    isAuthLoading: () => boolean;
    login: (payload: LoginPayload) => Promise<void>;
    register: (payload: RegisterPayload) => Promise<void>;
    logout: () => Promise<void>;
    updateUser: (updated: User) => void;
}

const AuthContext = createContext<AuthContextValue>();

export function AuthProvider(props: ParentProps) {
    const [user, setUser] = createSignal<User | null>(null);
    const [isAuthLoading, setIsAuthLoading] = createSignal(true);

    onMount(async () => {
        try {
            const existing = await verifyToken();
            setUser(existing);
        } finally {
            setIsAuthLoading(false);
        }
    });

    const handleLogin = async (payload: LoginPayload) => {
        if (isAuthLoading()) return;
        setIsAuthLoading(true);
        try {
            const res = await login(payload);
            setUser(res.user);
        } finally {
            setIsAuthLoading(false);
        }
    };

    const handleRegister = async (payload: RegisterPayload) => {
        if (isAuthLoading()) return;
        setIsAuthLoading(true);
        try {
            const res = await register(payload);
            setUser(res.user);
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
    };

    const isUserProfileComplete = (user: User | null) => {
        if (!user) return true;
        return Boolean(user.firstName?.trim() && user.lastName?.trim() && user.phoneNumber?.trim() && user.teamId != null && user.email != null);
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
                updateUser: setUser,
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
