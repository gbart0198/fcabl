import { Component, ParentProps, Show, createSignal } from 'solid-js';
import { Router, Route, Navigate } from '@solidjs/router';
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
import PaymentError from './pages/PaymentError';
import PaymentSuccess from './pages/PaymentSuccess';
import Support from './pages/Support';
import Sponsors from './pages/Sponsors';
import PrivacyPolicy from './pages/PrivacyPolicy';
import VerifyEmail from './pages/VerifyEmail';
import { AuthProvider, useAuth } from './store/auth';
import CompleteProfileModal from './components/ui/CompleteProfileModal';
import LoadingOverlay from './components/ui/LoadingOverlay';
import Toast from './components/ui/Toast';

const Layout: Component<ParentProps> = (props) => {
    const auth = useAuth();
    const [isResendingVerification, setIsResendingVerification] = createSignal(false);
    const [resendVerificationMessage, setResendVerificationMessage] = createSignal('');
    const [resendVerificationError, setResendVerificationError] = createSignal('');

    const handleResendVerification = async () => {
        if (isResendingVerification()) return;

        setIsResendingVerification(true);
        setResendVerificationMessage('');
        setResendVerificationError('');

        try {
            const message = await auth.requestVerificationEmail();
            setResendVerificationMessage(message);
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

    return (
        <div class="min-h-screen flex flex-col" style="background: linear-gradient(160deg, #0a1628 0%, #0d1b2e 40%, #0a1628 100%); color: #f1f5f9;">
            <Navbar />
            <main class="flex-1">
                {props.children}
            </main>
            <Footer />
            <Show when={auth.isAuthenticated() && !auth.isUserProfileComplete(auth.user())}>
                <CompleteProfileModal />
            </Show>
            <Show when={auth.isAuthLoading()}>
                <LoadingOverlay />
            </Show>
            <Show when={auth.showEmailUnverifiedToast()}>
                <Toast
                    message={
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
                            <Show when={!!resendVerificationMessage()}>
                                <span style="display: block; margin-top: 0.35rem; color: #bbf7d0;">
                                    {resendVerificationMessage()}
                                </span>
                            </Show>
                            <Show when={!!resendVerificationError()}>
                                <span style="display: block; margin-top: 0.35rem; color: #fca5a5;">
                                    {resendVerificationError()}
                                </span>
                            </Show>
                        </span>
                    }
                    onDismiss={auth.dismissEmailUnverifiedToast}
                />
            </Show>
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
                <Route path="/profile" component={Profile} />
                <Route path="/admin" component={AdminRoute} />
                <Route path="/password-reset" component={PasswordReset} />
                <Route path="/payment/success" component={PaymentSuccess} />
                <Route path="/payment/error" component={PaymentError} />
                <Route path="/verify-email" component={VerifyEmail} />
            </Router>
        </AuthProvider>
    );
};

export default App;
