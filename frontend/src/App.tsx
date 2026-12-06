import { Component, ErrorBoundary, For, ParentProps, Show, createEffect, createSignal, lazy, type JSX } from "solid-js";
import { Router, Route, Navigate, useNavigate } from '@solidjs/router';
import { withSentryErrorBoundary } from '@sentry/solid';
import { withSentryRouterRouting } from '@sentry/solid/solidrouter';
import { ApiError } from '@/api/client';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
// Public content routes stay in the entry bundle: they are the common
// landing/navigation targets, and splitting them would add a serialized
// round trip before first paint. Rarely-needed routes are code-split.
import Home from './pages/Home';
import Schedule from './pages/Schedule';
import Teams from './pages/Teams';
import TeamDetail from './pages/TeamDetail';
import Support from './pages/Support';
import Sponsors from './pages/Sponsors';
import PrivacyPolicy from './pages/PrivacyPolicy';
const Admin = lazy(() => import('./pages/Admin'));
const Profile = lazy(() => import('./pages/Profile'));
const PasswordReset = lazy(() => import('./pages/PasswordReset'));
const PaymentCancel = lazy(() => import('./pages/PaymentCancel'));
const PaymentError = lazy(() => import('./pages/PaymentError'));
const PaymentSuccess = lazy(() => import('./pages/PaymentSuccess'));
const Bylaws = lazy(() => import('./pages/Bylaws'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
import { AuthProvider, useAuth } from './store/auth';
import { getToasts, enqueueToast, dismissToast, dismissToastsByKey } from '@/store/toast';
import LoadingOverlay from './components/ui/LoadingOverlay';
import Toast from './components/ui/Toast';
import Modal from './components/ui/Modal';

// Sentry wrappers: route changes become navigation spans, and render errors
// inside a page are reported before the fallback is shown.
const SentryRouter = withSentryRouterRouting(Router);
const SentryErrorBoundary = withSentryErrorBoundary(ErrorBoundary);

const Layout: Component<ParentProps> = (props) => {
    const auth = useAuth();
    const navigate = useNavigate();
    const [isResendingVerification, setIsResendingVerification] = createSignal(false);
    const [resendVerificationError, setResendVerificationError] = createSignal('');
    const [isVerificationSentModalOpen, setIsVerificationSentModalOpen] = createSignal(false);
    const toasts = getToasts();

    const openCompleteProfileModalFromToast = () => {
        dismissToastsByKey('incomplete-profile');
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
                        style="background: transparent; border: none; padding: 0; color: var(--brand); text-decoration: underline; cursor: pointer; font: inherit;"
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
            key: 'incomplete-profile',
            message: (
                <span>
                    Your profile is not complete.{' '}
                    <button
                        type="button"
                        onClick={openCompleteProfileModalFromToast}
                        style="background: transparent; border: none; padding: 0; color: var(--brand); text-decoration: underline; cursor: pointer; font: inherit;"
                    >
                        Complete profile
                    </button>
                </span>
            ),
            durationMs: 5000,
        });

        auth.dismissIncompleteProfileToast();
    });

    return (
        <div class="min-h-screen flex flex-col">
            <a href="#main" class="skip-link">Skip to content</a>
            <Navbar />
            <main id="main" class="flex-1 mobile-nav-space">
                <SentryErrorBoundary
                    fallback={(_err, reset) => (
                        <div class="container mx-auto px-4 py-16 text-center">
                            <p style="margin-bottom: 16px;">Something went wrong loading this page.</p>
                            <button type="button" class="btn btn-primary" onClick={reset}>
                                Try again
                            </button>
                        </div>
                    )}
                >
                    {props.children}
                </SentryErrorBoundary>
            </main>
            <Footer />
            <Show when={auth.isAuthLoading()}>
                <LoadingOverlay />
            </Show>
            <Show when={toasts().length > 0}>
                <div class="toast-stack">
                    <For each={toasts()}>
                        {(toast) => (
                            <Toast
                                message={toast.message}
                                variant={toast.variant}
                                exiting={toast.exiting}
                                driftPx={toast.driftPx}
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
                size="sm"
            >
                <p class="muted" style="font-size: 14px; line-height: 1.6; margin: 0 0 20px;">
                    A new email verification message has been sent. Check your inbox and follow the link to verify your account.
                </p>
                <button
                    type="button"
                    class="btn btn-primary btn-block"
                    onClick={() => setIsVerificationSentModalOpen(false)}
                >
                    Done
                </button>
            </Modal>

            <style>{`
                .skip-link {
                    position: fixed;
                    top: 8px;
                    left: 8px;
                    z-index: 999;
                    transform: translateY(-160%);
                    padding: 10px 14px;
                    border-radius: 8px;
                    background: var(--ink);
                    color: #fff;
                    font-size: 13px;
                    font-weight: 600;
                }
                .skip-link:focus { transform: translateY(0); }
                .toast-stack {
                    position: fixed;
                    left: 50%;
                    bottom: calc(78px + env(safe-area-inset-bottom, 0));
                    transform: translateX(-50%);
                    z-index: 9999;
                    width: calc(100vw - 24px);
                    max-width: 420px;
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }
                @media (min-width: 768px) {
                    .toast-stack { bottom: 24px; }
                }
            `}</style>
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
            <SentryRouter root={Layout}>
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
            </SentryRouter>
        </AuthProvider>
    );
};

export default App;
