import { Component, For, ParentProps, Show, createEffect, createSignal, onCleanup, type JSX } from 'solid-js';
import { Router, Route, Navigate, useNavigate } from '@solidjs/router';
import { ApiError } from '@/api/client';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Home from './pages/Home';
import Schedule from './pages/Schedule';
import Teams from './pages/Teams';
import TeamDetail from './pages/TeamDetail';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import PasswordReset from './pages/PasswordReset';
import PaymentCancel from './pages/PaymentCancel';
import PaymentError from './pages/PaymentError';
import PaymentSuccess from './pages/PaymentSuccess';
import Support from './pages/Support';
import Sponsors from './pages/Sponsors';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Bylaws from './pages/Bylaws';
import VerifyEmail from './pages/VerifyEmail';
import { AuthProvider, useAuth } from './store/auth';
import LoadingOverlay from './components/ui/LoadingOverlay';
import Toast from './components/ui/Toast';
import Modal from './components/ui/Modal';

interface ToastItem {
    id: number;
    key?: string;
    message: string | JSX.Element;
    durationMs?: number;
    onDismiss?: () => void;
}

const Layout: Component<ParentProps> = (props) => {
    const auth = useAuth();
    const navigate = useNavigate();
    const [isResendingVerification, setIsResendingVerification] = createSignal(false);
    const [resendVerificationError, setResendVerificationError] = createSignal('');
    const [isVerificationSentModalOpen, setIsVerificationSentModalOpen] = createSignal(false);
    const [toasts, setToasts] = createSignal<ToastItem[]>([]);
    let nextToastId = 1;
    const toastTimers = new Map<number, number>();

    const dismissToast = (toastId: number) => {
        let dismissed: ToastItem | undefined;
        setToasts((prev) => {
            const index = prev.findIndex((toast) => toast.id === toastId);
            if (index === -1) return prev;

            dismissed = prev[index];
            const next = [...prev];
            next.splice(index, 1);
            return next;
        });

        const timerId = toastTimers.get(toastId);
        if (timerId != null) {
            window.clearTimeout(timerId);
            toastTimers.delete(toastId);
        }

        dismissed?.onDismiss?.();
    };

    const dismissToastsByKey = (key: string) => {
        const ids = toasts()
            .filter((toast) => toast.key === key)
            .map((toast) => toast.id);
        for (const id of ids) dismissToast(id);
    };

    const enqueueToast = (toast: Omit<ToastItem, 'id'>) => {
        if (toast.key && toasts().some((existingToast) => existingToast.key === toast.key)) {
            return;
        }

        const id = nextToastId++;
        const item: ToastItem = { id, ...toast };
        setToasts((prev) => [...prev, item]);

        if (item.durationMs != null && item.durationMs > 0) {
            const timeoutId = window.setTimeout(() => {
                dismissToast(id);
            }, item.durationMs);
            toastTimers.set(id, timeoutId);
        }
    };

    const openCompleteProfileModalFromToast = () => {
        auth.requestOpenCompleteProfileModal();
        navigate('/profile');
    };

    const handleResendVerification = async () => {
        if (isResendingVerification()) return;

        setIsResendingVerification(true);
        setResendVerificationError('');

        try {
            await auth.requestVerificationEmail();
            setIsVerificationSentModalOpen(true);
        } catch (error) {
            setResendVerificationError(
                error instanceof ApiError
                    ? error.message
                    : 'Unable to resend verification email.',
            );
        } finally {
            setIsResendingVerification(false);
        }
    };

    createEffect(() => {
        if (!auth.showEmailUnverifiedToast()) {
            dismissToastsByKey('email-unverified');
            return;
        }

        enqueueToast({
            key: 'email-unverified',
            message: (
                <span>
                    Your email address is not verified.{' '}
                    <button
                        type="button"
                        onClick={handleResendVerification}
                        disabled={isResendingVerification()}
                        style="background: transparent; border: none; padding: 0; color: #fef08a; text-decoration: underline; cursor: pointer; font: inherit;"
                    >
                        {isResendingVerification() ? 'Sending...' : 'Resend verification email'}
                    </button>
                    <Show when={!!resendVerificationError()}>
                        <span style="display: block; margin-top: 0.35rem; color: #fca5a5;">
                            {resendVerificationError()}
                        </span>
                    </Show>
                </span>
            ),
            onDismiss: auth.dismissEmailUnverifiedToast,
        });
    });

    createEffect(() => {
        if (!auth.showIncompleteProfileToast()) return;

        enqueueToast({
            message: (
                <span>
                    Your profile is not complete.{' '}
                    <button
                        type="button"
                        onClick={openCompleteProfileModalFromToast}
                        style="background: transparent; border: none; padding: 0; color: #fef08a; text-decoration: underline; cursor: pointer; font: inherit;"
                    >
                        Complete profile
                    </button>
                </span>
            ),
            durationMs: 5000,
        });

        auth.dismissIncompleteProfileToast();
    });

    onCleanup(() => {
        for (const timerId of toastTimers.values()) {
            window.clearTimeout(timerId);
        }
        toastTimers.clear();
    });

    return (
        <div class="min-h-screen flex flex-col" style="background: linear-gradient(160deg, #0a1628 0%, #0d1b2e 40%, #0a1628 100%); color: #f1f5f9;">
            <Navbar />
            <main class="flex-1">
                {props.children}
            </main>
            <Footer />
            <Show when={auth.isAuthLoading()}>
                <LoadingOverlay />
            </Show>
            <Show when={toasts().length > 0}>
                <div style="position: fixed; bottom: 1.5rem; left: 50%; transform: translateX(-50%); z-index: 9999; width: calc(100vw - 2rem); max-width: 26rem; display: flex; flex-direction: column; gap: 0.6rem;">
                    <For each={toasts()}>
                        {(toast) => (
                            <Toast
                                message={toast.message}
                                onDismiss={() => dismissToast(toast.id)}
                            />
                        )}
                    </For>
                </div>
            </Show>
            <Modal
                isOpen={isVerificationSentModalOpen()}
                onClose={() => setIsVerificationSentModalOpen(false)}
                title="Email verification sent"
            >
                <p style="font-size: 0.9rem; line-height: 1.5; color: rgba(255,255,255,0.78); margin-bottom: 1.25rem;">
                    A new email verification message has been sent.
                </p>
                <button
                    type="button"
                    onClick={() => setIsVerificationSentModalOpen(false)}
                    style="width: 100%; padding: 0.65rem 0.9rem; border-radius: 10px; border: 1px solid rgba(212,185,63,0.38); background: rgba(212,185,63,0.12); color: #fef3c7; font-weight: 600; cursor: pointer;"
                >
                    Close
                </button>
            </Modal>
        </div>
    );
};

const AdminRoute: Component = () => {
    const auth = useAuth();

    return (
        <Show when={!auth.isAuthLoading()}>
            <Show when={auth.isAuthenticated() && auth.isAdmin()} fallback={<Navigate href="/" />}>
                <Admin />
            </Show>
        </Show>
    );
};

const App: Component = () => {
    return (
        <AuthProvider>
            <Router root={Layout}>
                <Route path="/" component={Home} />
                <Route path="/schedule" component={Schedule} />
                <Route path="/teams" component={Teams} />
                <Route path="/teams/:id" component={TeamDetail} />
                <Route path="/support" component={Support} />
                <Route path="/sponsors" component={Sponsors} />
                <Route path="/privacy-policy" component={PrivacyPolicy} />
                <Route path="/bylaws" component={Bylaws} />
                <Route path="/profile" component={Profile} />
                <Route path="/admin" component={AdminRoute} />
                <Route path="/password-reset" component={PasswordReset} />
                <Route path="/payment/cancel" component={PaymentCancel} />
                <Route path="/payment/success" component={PaymentSuccess} />
                <Route path="/payment/error" component={PaymentError} />
                <Route path="/verify-email" component={VerifyEmail} />
            </Router>
        </AuthProvider>
    );
};

export default App;
