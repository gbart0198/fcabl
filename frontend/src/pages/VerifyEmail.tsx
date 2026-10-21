import { A, useSearchParams } from '@solidjs/router';
import { Component, Show, createEffect, createSignal, onMount } from 'solid-js';
import { verifyEmailToken } from '@/api/auth';
import { ApiError } from '@/api/client';
import Button from '@/components/ui/Button';
import AuthModal from '@/components/ui/AuthModal';
import { LoadingState } from '@/components/ui/Loading';
import { useAuth } from '@/store/auth';

const capitalizeMessage = (message: string) =>
  message.replace(/\b\w+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1));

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
          error instanceof ApiError
            ? error.message
            : 'Unable to verify email.',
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
      <div class="min-h-screen py-10 sm:py-16">
        <div class="container mx-auto px-4 max-w-3xl">
          <div
            style="position: relative; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); border-radius: 16px; overflow: hidden; padding: 2rem; text-align: center;"
          >
            <div
              style={`position: absolute; top: 0; left: 0; right: 0; height: 2px; background: ${errorMessage() ? 'linear-gradient(90deg, #ef4444, #dc2626)' : 'transparent'};`}
            />

            <Show when={isSubmitting()}>
              <LoadingState message="Verifying your email..." />
            </Show>

            <Show when={!isSubmitting() && !!successMessage()}>
              <div>
                <div
                  style="width: 4rem; height: 4rem; margin: 0 auto 1rem; background: linear-gradient(135deg, #d4b93f, #b4992f); border-radius: 50%; display: flex; align-items: center; justify-content: center;"
                >
                  <svg
                    style="width: 2rem; height: 2rem; color: #0d1b2e;"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <h1
                  style="font-family: 'Barlow Condensed', sans-serif; font-size: clamp(2rem, 5vw, 2.75rem); font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #ffffff; margin-bottom: 0.75rem;"
                >
                  Email Verified
                </h1>
                <p style="color: rgba(255,255,255,0.72); font-size: 1rem; line-height: 1.6; margin-bottom: 1.5rem;">
                  Your email has been successfully verified.
                </p>
                <Show when={!auth.isAuthLoading() && auth.isAuthenticated()}>
                  <A href="/">
                    <Button variant="secondary">Return Home</Button>
                  </A>
                </Show>
                <Show when={!auth.isAuthLoading() && !auth.isAuthenticated()}>
                  <Button variant="secondary" onClick={() => setIsAuthOpen(true)}>
                    Login
                  </Button>
                </Show>
              </div>
            </Show>

            <Show when={!isSubmitting() && !!errorMessage()}>
              <div>
                <div
                  style="width: 4rem; height: 4rem; margin: 0 auto 1rem; background: rgba(239,68,68,0.12); border-radius: 50%; display: flex; align-items: center; justify-content: center;"
                >
                  <svg
                    style="width: 2rem; height: 2rem; color: #f87171;"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M12 8v4m0 4h.01M5.07 19h13.86c1.54 0 2.5-1.67 1.73-3L13.73 4c-.77-1.33-2.69-1.33-3.46 0L3.34 16c-.77 1.33.19 3 1.73 3z"
                    />
                  </svg>
                </div>
                <h1
                  style="font-family: 'Barlow Condensed', sans-serif; font-size: clamp(2rem, 5vw, 2.75rem); font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #ffffff; margin-bottom: 0.75rem;"
                >
                  Verification Failed
                </h1>
                <p style="color: #fca5a5; font-size: 1rem; line-height: 1.6; margin-bottom: 1.5rem;">
                  {errorMessage()}
                </p>
              </div>
            </Show>
          </div>
        </div>
      </div>

      <AuthModal isOpen={isAuthOpen()} onClose={() => setIsAuthOpen(false)} />
    </>
  );
};

export default VerifyEmail;
