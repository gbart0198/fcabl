import { A, useSearchParams } from '@solidjs/router';
import { Component, Show, createEffect, createSignal, onMount } from 'solid-js';
import { verifyEmailToken } from '@/api/auth';
import { ApiError } from '@/api/client';
import Button from '@/components/ui/Button';
import AuthModal from '@/components/ui/AuthModal';
import { LoadingState } from '@/components/ui/Loading';
import { useAuth } from '@/store/auth';

const capitalizeMessage = (message: string) => {
  const trimmed = message.trim();
  if (!trimmed) return trimmed;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
};

const VerifyEmail: Component = () => {
  const auth = useAuth();
  const [searchParams] = useSearchParams();
  const [isSubmitting, setIsSubmitting] = createSignal(true);
  const [successMessage, setSuccessMessage] = createSignal('');
  const [errorMessage, setErrorMessage] = createSignal('');
  const [isAuthOpen, setIsAuthOpen] = createSignal(false);

  onMount(async () => {
    const rawToken = searchParams.token;
    const token = typeof rawToken === 'string' ? rawToken.trim() : '';

    if (!token) {
      setErrorMessage('Token is required.');
      setIsSubmitting(false);
      return;
    }

    try {
      const message = await verifyEmailToken(token);
      setSuccessMessage(message);
    } catch (error) {
      setErrorMessage(
        capitalizeMessage(
          error instanceof ApiError ? error.message : 'Unable to verify email.',
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  });

  createEffect(() => {
    if (!successMessage() || auth.isAuthLoading()) return;
    const currentUser = auth.user();
    if (!currentUser || currentUser.emailVerified === true) return;

    auth.updateUser({ ...currentUser, emailVerified: true });
    auth.dismissEmailUnverifiedToast();
  });

  return (
    <>
      <div class="page">
        <div class="app-container">
          <div class="verify-card card">
            <Show when={isSubmitting()}>
              <LoadingState message="Verifying your email…" />
            </Show>

            <Show when={!isSubmitting() && !!successMessage()}>
              <div class="verify-icon success" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                  <path d="m5 13 4 4L19 7" />
                </svg>
              </div>
              <div class="eyebrow">Email verified</div>
              <h1 class="display-lg" style="margin: 6px 0 8px;">You're verified.</h1>
              <p class="muted" style="margin: 0 auto 22px; max-width: 380px; font-size: 14.5px; line-height: 1.6;">
                Your email has been successfully verified.
                {successMessage()}
              </p>
              <Show when={!auth.isAuthLoading() && auth.isAuthenticated()}>
                <A href="/">
                  <Button variant="primary" class="btn-block">Return home</Button>
                </A>
              </Show>
              <Show when={!auth.isAuthLoading() && !auth.isAuthenticated()}>
                <Button variant="primary" class="btn-block" onClick={() => setIsAuthOpen(true)}>
                  Sign in
                </Button>
              </Show>
            </Show>

            <Show when={!isSubmitting() && !!errorMessage()}>
              <div class="verify-icon error" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 8v4m0 4h.01" />
                  <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
                </svg>
              </div>
              <div class="eyebrow">Verification failed</div>
              <h1 class="display-lg" style="margin: 6px 0 8px;">That link didn't work.</h1>
              <p class="muted" style="margin: 0 auto 22px; max-width: 380px; font-size: 14.5px; line-height: 1.6;">
                {errorMessage()}
              </p>
              <A href="/support">
                <Button variant="primary" class="btn-block">Contact support</Button>
              </A>
              <A href="/" class="back-link" style="margin-top: 12px;">Back to home</A>
            </Show>
          </div>
        </div>

        <style>{`
          .verify-card {
            max-width: 480px;
            margin: 24px auto;
            padding: 36px 24px;
            text-align: center;
          }

          @media (min-width: 640px) {
            .verify-card { margin: 48px auto; padding: 44px 36px; }
          }

          .verify-icon {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 52px;
            height: 52px;
            margin: 0 auto 18px;
            border-radius: 14px;
            border: 1px solid transparent;
          }

          .verify-icon svg { width: 24px; height: 24px; }

          .verify-icon.success {
            background: var(--success-soft);
            border-color: #abefc6;
            color: var(--success);
          }

          .verify-icon.error {
            background: var(--danger-soft);
            border-color: #fecdca;
            color: var(--danger);
          }

          .back-link {
            display: inline-flex;
            color: var(--ink-3);
            font-size: 13px;
            font-weight: 500;
          }

          .back-link:hover { color: var(--ink); }
        `}</style>
      </div>

      <AuthModal isOpen={isAuthOpen()} onClose={() => setIsAuthOpen(false)} />
    </>
  );
};

export default VerifyEmail;
