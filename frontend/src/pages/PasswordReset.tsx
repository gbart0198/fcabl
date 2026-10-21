import { A, useSearchParams } from '@solidjs/router';
import { Component, Show, createMemo, createSignal } from 'solid-js';
import { confirmPasswordReset } from '@/api/auth';
import { ApiError } from '@/api/client';
import Button from '@/components/ui/Button';

const PASSWORD_RESET_ERROR_MESSAGE = 'There was an error processing your request. Please contact support@fcabl.com if this persists.';

const formatPasswordResetError = (message?: string) => {
  if (!message?.trim()) return PASSWORD_RESET_ERROR_MESSAGE;
  return `There was an error processing your request: ${message}. Please contact support@fcabl.com if this persists.`;
};

const inputClass =
  'w-full px-3 py-2.5 rounded-lg text-sm text-white placeholder-white/25 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent transition-all duration-150';
const inputStyle =
  'background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.12); color: #ffffff;';
const labelStyle = 'display: block; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: rgba(255,255,255,0.4); margin-bottom: 0.4rem;';

const PasswordReset: Component = () => {
  const [searchParams] = useSearchParams();
  const [password, setPassword] = createSignal('');
  const [confirmPassword, setConfirmPassword] = createSignal('');
  const [errorMessage, setErrorMessage] = createSignal('');
  const [successMessage, setSuccessMessage] = createSignal('');
  const [isSubmitting, setIsSubmitting] = createSignal(false);

  const token = createMemo(() => {
    const raw = searchParams.token;
    return typeof raw === 'string' ? raw.trim() : '';
  });

  const handleSubmit = async (e: Event) => {
    e.preventDefault();

    if (isSubmitting()) return;

    setErrorMessage('');
    setSuccessMessage('');

    if (!token()) {
      setErrorMessage('Token is required.');
      return;
    }

    if (password() !== confirmPassword()) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);

    try {
      await confirmPasswordReset({ token: token(), password: password() });
      setSuccessMessage('Your password has been reset successfully.');
      setPassword('');
      setConfirmPassword('');
    } catch (error) {
      setErrorMessage(error instanceof ApiError ? formatPasswordResetError(error.message) : PASSWORD_RESET_ERROR_MESSAGE);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="min-h-screen py-10 sm:py-16">
      <div class="container mx-auto px-4 max-w-3xl">
        <div
          style={`position: relative; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); border-radius: 16px; overflow: hidden; padding: 2rem; ${successMessage() ? 'text-align: center;' : ''}`}
        >
          <div
            style={`position: absolute; top: 0; left: 0; right: 0; height: 2px; background: ${errorMessage() ? 'linear-gradient(90deg, #ef4444, #dc2626)' : 'transparent'};`}
          />

          <Show
            when={!successMessage()}
            fallback={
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
                  Password Updated
                </h1>
                <p style="color: rgba(255,255,255,0.72); font-size: 1rem; line-height: 1.6; margin-bottom: 1.5rem;">
                  {successMessage()}
                </p>
                <A href="/">
                  <Button variant="secondary">Return Home</Button>
                </A>
              </div>
            }
          >
            <div style="max-width: 28rem; margin: 0 auto;">
              <div style="text-align: center; margin-bottom: 1.75rem;">
                <p style="font-size: 0.78rem; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; color: rgba(212,185,63,0.7); margin-bottom: 0.6rem;">
                  Account Recovery
                </p>
                <h1
                  style="font-family: 'Barlow Condensed', sans-serif; font-size: clamp(2rem, 5vw, 2.75rem); font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #ffffff; margin-bottom: 0.75rem;"
                >
                  Reset Password
                </h1>
                <p style="color: rgba(255,255,255,0.62); font-size: 0.95rem; line-height: 1.6;">
                  Create a new password to regain access to your FCABL account.
                </p>
              </div>

              <Show when={errorMessage()}>
                <div style="background: rgba(239,68,68,0.10); border: 1px solid rgba(239,68,68,0.25); border-radius: 8px; padding: 0.7rem 0.85rem; font-size: 0.82rem; color: #fca5a5; margin-bottom: 1rem; display: flex; align-items: center; gap: 0.45rem; line-height: 1.5;">
                  <svg style="width: 0.9rem; height: 0.9rem; flex-shrink: 0;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10" stroke-width="2" />
                    <line x1="12" y1="8" x2="12" y2="12" stroke-width="2" stroke-linecap="round" />
                    <line x1="12" y1="16" x2="12.01" y2="16" stroke-width="2" stroke-linecap="round" />
                  </svg>
                  {errorMessage()}
                </div>
              </Show>

              <form onSubmit={handleSubmit} class="space-y-4">
                <div>
                  <label style={labelStyle}>New Password</label>
                  <input
                    type="password"
                    class={inputClass}
                    style={inputStyle}
                    value={password()}
                    onInput={(e) => setPassword(e.currentTarget.value)}
                    required
                    autocomplete="new-password"
                  />
                </div>
                <div>
                  <label style={labelStyle}>Confirm Password</label>
                  <input
                    type="password"
                    class={inputClass}
                    style={inputStyle}
                    value={confirmPassword()}
                    onInput={(e) => setConfirmPassword(e.currentTarget.value)}
                    required
                    autocomplete="new-password"
                  />
                </div>
                <Button type="submit" variant="primary" class="w-full" disabled={isSubmitting()}>
                  {isSubmitting() ? 'Updating...' : 'Reset Password'}
                </Button>
              </form>
            </div>
          </Show>
        </div>
      </div>
    </div>
  );
};

export default PasswordReset;
