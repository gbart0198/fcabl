import { A, useSearchParams } from '@solidjs/router';
import { Component, Show, createMemo, createSignal } from 'solid-js';
import { confirmPasswordReset } from '@/api/auth';
import { ApiError } from '@/api/client';
import Button from '@/components/ui/Button';
import ResultPage from '@/components/ui/ResultPage';

const PASSWORD_RESET_ERROR_MESSAGE = 'There was an error processing your request. Please contact support@fcabl.com if this persists.';

const formatPasswordResetError = (message?: string) => {
  if (!message?.trim()) return PASSWORD_RESET_ERROR_MESSAGE;
  return `There was an error processing your request: ${message}. Please contact support@fcabl.com if this persists.`;
};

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
    <Show
      when={!successMessage()}
      fallback={
        <ResultPage
          tone="success"
          eyebrow="Account recovery"
          title="Password updated."
          description={successMessage()}
          actions={
            <A href="/">
              <Button variant="primary" class="btn-block">Return home</Button>
            </A>
          }
        />
      }
    >
      <div class="page">
        <div class="app-container">
          <div class="auth-card">
            <div class="eyebrow">Account recovery</div>
            <h1 class="display-lg" style="margin: 6px 0 8px;">Reset password</h1>
            <p class="muted" style="margin: 0 0 22px; font-size: 14px; line-height: 1.6;">
              Create a new password to regain access to your FCABL account.
            </p>

            <Show when={errorMessage()}>
              <div class="alert alert-error" role="alert" style="margin-bottom: 16px;">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 8v4m0 4h.01" />
                </svg>
                <span>{errorMessage()}</span>
              </div>
            </Show>

            <form onSubmit={handleSubmit} class="auth-form">
              <div>
                <label class="label" for="reset-password">New password</label>
                <input
                  id="reset-password"
                  type="password"
                  class="input"
                  value={password()}
                  onInput={(e) => setPassword(e.currentTarget.value)}
                  required
                  autocomplete="new-password"
                />
              </div>
              <div>
                <label class="label" for="reset-confirm">Confirm password</label>
                <input
                  id="reset-confirm"
                  type="password"
                  class="input"
                  value={confirmPassword()}
                  onInput={(e) => setConfirmPassword(e.currentTarget.value)}
                  required
                  autocomplete="new-password"
                />
              </div>
              <Button type="submit" variant="primary" class="btn-block" disabled={isSubmitting()}>
                {isSubmitting() ? 'Updating…' : 'Reset password'}
              </Button>
            </form>

            <A href="/" class="back-link" style="margin-top: 18px;">
              Back to home
            </A>
          </div>
        </div>

        <style>{`
          .auth-card {
            max-width: 420px;
            margin: 24px auto;
            padding: 28px 24px;
            border: 1px solid var(--line);
            border-radius: var(--radius-xl);
            background: var(--surface);
            box-shadow: var(--shadow-sm);
          }

          @media (min-width: 640px) {
            .auth-card { margin: 48px auto; padding: 32px; }
          }

          .auth-form {
            display: flex;
            flex-direction: column;
            gap: 14px;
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
    </Show>
  );
};

export default PasswordReset;
