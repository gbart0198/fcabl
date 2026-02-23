import { createSignal, Show } from 'solid-js';
import Modal from './Modal';
import Button from './Button';
import { useAuth } from '@/store/auth';
import { ApiError } from '@/api/client';

interface AuthModalProps {
    isOpen: boolean;
    onClose: () => void;
}

type Tab = 'login' | 'register';

export default function AuthModal(props: AuthModalProps) {
    const auth = useAuth();
    const [tab, setTab] = createSignal<Tab>('login');
    const [error, setError] = createSignal('');
    const [loading, setLoading] = createSignal(false);

    // Login fields
    const [loginEmail, setLoginEmail] = createSignal('');
    const [loginPassword, setLoginPassword] = createSignal('');

    // Register fields
    const [regFirstName, setRegFirstName] = createSignal('');
    const [regLastName, setRegLastName] = createSignal('');
    const [regEmail, setRegEmail] = createSignal('');
    const [regPhone, setRegPhone] = createSignal('');
    const [regPassword, setRegPassword] = createSignal('');

    const switchTab = (t: Tab) => {
        setTab(t);
        setError('');
    };

    const handleLogin = async (e: Event) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await auth.login({ email: loginEmail(), password: loginPassword() });
            props.onClose();
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Login failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleRegister = async (e: Event) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await auth.register({
                email: regEmail(),
                password: regPassword(),
                firstName: regFirstName(),
                lastName: regLastName(),
                phoneNumber: regPhone(),
            });
            props.onClose();
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Registration failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleSignIn = () => {
        window.location.href = '/api/auth/google';
    };

    const inputClass =
        'w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent';
    const labelClass = 'block text-sm font-medium text-gray-700 mb-1';

    return (
        <Modal isOpen={props.isOpen} onClose={props.onClose}>
            {/* Tabs */}
            <div class="flex border-b border-gray-200 mb-6">
                <button
                    class={`flex-1 py-2 text-sm font-semibold transition-colors ${tab() === 'login' ? 'border-b-2 border-primary text-primary' : 'text-gray-500 hover:text-gray-700'}`}
                    onClick={() => switchTab('login')}
                >
                    Login
                </button>
                <button
                    class={`flex-1 py-2 text-sm font-semibold transition-colors ${tab() === 'register' ? 'border-b-2 border-primary text-primary' : 'text-gray-500 hover:text-gray-700'}`}
                    onClick={() => switchTab('register')}
                >
                    Register
                </button>
            </div>

            {/* Google Sign-In */}
            <button
                type="button"
                onClick={handleGoogleSignIn}
                class="w-full flex items-center justify-center gap-3 px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors mb-4"
            >
                <svg class="w-5 h-5" viewBox="0 0 24 24">
                    <path
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        fill="#4285F4"
                    />
                    <path
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        fill="#34A853"
                    />
                    <path
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                        fill="#FBBC05"
                    />
                    <path
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        fill="#EA4335"
                    />
                </svg>
                Sign in with Google
            </button>

            {/* Divider */}
            <div class="flex items-center gap-3 mb-4">
                <div class="flex-1 h-px bg-gray-200" />
                <span class="text-xs text-gray-400">or</span>
                <div class="flex-1 h-px bg-gray-200" />
            </div>

            {/* Error message */}
            <Show when={error()}>
                <p class="text-sm text-red-600 mb-4">{error()}</p>
            </Show>

            {/* Login form */}
            <Show when={tab() === 'login'}>
                <form onSubmit={handleLogin} class="space-y-4">
                    <div>
                        <label class={labelClass}>Email</label>
                        <input
                            type="email"
                            class={inputClass}
                            value={loginEmail()}
                            onInput={(e) => setLoginEmail(e.currentTarget.value)}
                            required
                            autocomplete="email"
                        />
                    </div>
                    <div>
                        <label class={labelClass}>Password</label>
                        <input
                            type="password"
                            class={inputClass}
                            value={loginPassword()}
                            onInput={(e) => setLoginPassword(e.currentTarget.value)}
                            required
                            autocomplete="current-password"
                        />
                    </div>
                    <Button type="submit" variant="primary" class="w-full">
                        {loading() ? 'Signing in…' : 'Sign In'}
                    </Button>
                </form>
            </Show>

            {/* Register form */}
            <Show when={tab() === 'register'}>
                <form onSubmit={handleRegister} class="space-y-4">
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class={labelClass}>First name</label>
                            <input
                                type="text"
                                class={inputClass}
                                value={regFirstName()}
                                onInput={(e) => setRegFirstName(e.currentTarget.value)}
                                required
                                autocomplete="given-name"
                            />
                        </div>
                        <div>
                            <label class={labelClass}>Last name</label>
                            <input
                                type="text"
                                class={inputClass}
                                value={regLastName()}
                                onInput={(e) => setRegLastName(e.currentTarget.value)}
                                required
                                autocomplete="family-name"
                            />
                        </div>
                    </div>
                    <div>
                        <label class={labelClass}>Email</label>
                        <input
                            type="email"
                            class={inputClass}
                            value={regEmail()}
                            onInput={(e) => setRegEmail(e.currentTarget.value)}
                            required
                            autocomplete="email"
                        />
                    </div>
                    <div>
                        <label class={labelClass}>Phone number</label>
                        <input
                            type="tel"
                            class={inputClass}
                            placeholder="+12034567890"
                            value={regPhone()}
                            onInput={(e) => setRegPhone(e.currentTarget.value)}
                            required
                            autocomplete="tel"
                        />
                    </div>
                    <div>
                        <label class={labelClass}>Password</label>
                        <input
                            type="password"
                            class={inputClass}
                            value={regPassword()}
                            onInput={(e) => setRegPassword(e.currentTarget.value)}
                            required
                            autocomplete="new-password"
                        />
                    </div>
                    <Button type="submit" variant="primary" class="w-full">
                        {loading() ? 'Creating account…' : 'Create Account'}
                    </Button>
                </form>
            </Show>
        </Modal>
    );
}
