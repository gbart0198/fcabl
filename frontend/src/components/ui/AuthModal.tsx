import { createEffect, createSignal, Show } from 'solid-js';
import Modal from './Modal';
import Button from './Button';
import PhoneInput from './PhoneInput';
import { useAuth } from '@/store/auth';
import { requestPasswordReset } from '@/api/auth';
import { ApiError } from '@/api/client';
import { REGISTRATION_OPEN } from '@/config';
import { enqueueToast } from '@/store/toast';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Tab = 'login' | 'register';

const PASSWORD_RESET_SUCCESS_MESSAGE = 'If there is an associated account with the provided email, a link will be sent.';
const PASSWORD_RESET_ERROR_MESSAGE = 'There was an error processing your request. Please contact support@fcabl.com if this persists.';

const EyeIcon = (props: { open: boolean }) => (
  <Show
    when={props.open}
    fallback={
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    }
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m4 4 16 16" />
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 11 7 11 7a13.16 13.16 0 0 1-2.1 2.95" />
      <path d="M6.61 6.61A13.53 13.53 0 0 0 1 12s4 7 11 7a10.44 10.44 0 0 0 5.27-1.42" />
    </svg>
  </Show>
);

function PasswordField(props: {
  id: string;
  label: string;
  value: string;
  onInput: (value: string) => void;
  show: boolean;
  onToggle: () => void;
  autocomplete: string;
}) {
  return (
    <div>
      <label class="label" for={props.id}>{props.label}</label>
      <div class="auth-password">
        <input
          id={props.id}
          type={props.show ? 'text' : 'password'}
          class="input"
          value={props.value}
          onInput={(e) => props.onInput(e.currentTarget.value)}
          required
          autocomplete={props.autocomplete}
        />
        <button
          type="button"
          class="auth-password-toggle"
          onClick={props.onToggle}
          aria-label={props.show ? 'Hide password' : 'Show password'}
          aria-pressed={props.show}
        >
          <EyeIcon open={props.show} />
        </button>
      </div>
    </div>
  );
}

export default function AuthModal(props: AuthModalProps) {
  const auth = useAuth();
  const [tab, setTab] = createSignal<Tab>('login');
  const [message, setMessage] = createSignal('');
  const [isForgotPassword, setIsForgotPassword] = createSignal(false);
  const [isRequestingPasswordReset, setIsRequestingPasswordReset] = createSignal(false);

  const [loginEmail, setLoginEmail] = createSignal('');
  const [loginPassword, setLoginPassword] = createSignal('');
  const [showLoginPassword, setShowLoginPassword] = createSignal(false);

  const [regFirstName, setRegFirstName] = createSignal('');
  const [regLastName, setRegLastName] = createSignal('');
  const [regEmail, setRegEmail] = createSignal('');
  const [regPhone, setRegPhone] = createSignal('');
  const [regPhoneValid, setRegPhoneValid] = createSignal(false);
  const [regPassword, setRegPassword] = createSignal('');
  const [regConfirmPassword, setRegConfirmPassword] = createSignal('');
  const [showRegPassword, setShowRegPassword] = createSignal(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = createSignal(false);

  const resetRegistrationPasswords = () => {
    setRegPassword('');
    setRegConfirmPassword('');
    setShowRegPassword(false);
    setShowRegConfirmPassword(false);
  };

  createEffect(() => {
    if (!props.isOpen) {
      resetRegistrationPasswords();
    }
  });

  const switchTab = (t: Tab) => {
    setTab(t);
    setMessage('');
    setIsForgotPassword(false);
    setShowLoginPassword(false);
    setShowRegPassword(false);
    setShowRegConfirmPassword(false);
  };

  const resetFeedback = () => setMessage('');

  const openForgotPassword = () => {
    resetFeedback();
    setIsForgotPassword(true);
  };

  const closeForgotPassword = () => {
    resetFeedback();
    setIsForgotPassword(false);
  };

  const capitalizeFirstLetter = (value: string) => {
    if (!value) return value;
    return value.charAt(0).toUpperCase() + value.slice(1);
  };

  const handleLogin = async (e: Event) => {
    e.preventDefault();
    resetFeedback();
    try {
      await auth.login({ email: loginEmail(), password: loginPassword() });
      props.onClose();
    } catch (err) {
      enqueueToast({
        message: err instanceof ApiError ? capitalizeFirstLetter(err.message) : 'Login failed. Please try again.',
        variant: 'error',
      });
    }
  };

  const handleRegister = async (e: Event) => {
    e.preventDefault();
    resetFeedback();

    if (!regPhoneValid()) {
      enqueueToast({ message: 'Please enter a valid phone number.', variant: 'error' });
      return;
    }

    if (regPassword() !== regConfirmPassword()) {
      enqueueToast({ message: 'Password confirmation is incorrect. Please make sure both passwords match.', variant: 'error' });
      return;
    }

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
      enqueueToast({
        message: err instanceof ApiError ? capitalizeFirstLetter(err.message) : 'Registration failed. Please try again.',
        variant: 'error',
      });
    }
  };

  const handleForgotPassword = async (e: Event) => {
    e.preventDefault();
    if (isRequestingPasswordReset()) return;

    resetFeedback();
    setIsRequestingPasswordReset(true);

    try {
      await requestPasswordReset({ email: loginEmail().trim() });
      setMessage(PASSWORD_RESET_SUCCESS_MESSAGE);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 400 || err.status >= 500)) {
        enqueueToast({ message: PASSWORD_RESET_ERROR_MESSAGE, variant: 'error' });
      } else {
        enqueueToast({
          message: err instanceof ApiError ? capitalizeFirstLetter(err.message) : PASSWORD_RESET_ERROR_MESSAGE,
          variant: 'error',
        });
      }
    } finally {
      setIsRequestingPasswordReset(false);
    }
  };

  const handleGoogleSignIn = () => {
    window.location.href = '/api/auth/google';
  };

  const title = () =>
    isForgotPassword()
      ? 'Reset your password'
      : tab() === 'login'
        ? 'Welcome back'
        : 'Create an account';

  return (
    <Modal isOpen={props.isOpen} onClose={props.onClose} title={title()}>
      <Show when={!isForgotPassword()}>
        <div class="auth-tabs" role="tablist" aria-label="Account access">
          <button
            type="button"
            role="tab"
            aria-selected={tab() === 'login'}
            class={`auth-tab${tab() === 'login' ? ' active' : ''}`}
            onClick={() => switchTab('login')}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab() === 'register'}
            class={`auth-tab${tab() === 'register' ? ' active' : ''}`}
            onClick={() =>
              REGISTRATION_OPEN
                ? switchTab('register')
                : setMessage('Registration has now closed. Please contact support@fcabl.com with any issues.')
            }
            aria-disabled={!REGISTRATION_OPEN}
          >
            Register
          </button>
        </div>

        <button type="button" class="auth-google" onClick={handleGoogleSignIn}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
          </svg>
          Continue with Google
        </button>

        <div class="auth-divider">
          <span>or</span>
        </div>
      </Show>

      <Show when={message()}>
        <div class="alert alert-success auth-message" role="status">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m5 13 4 4L19 7" />
          </svg>
          <span>{message()}</span>
        </div>
      </Show>

      <Show when={tab() === 'login'}>
        <Show
          when={!isForgotPassword()}
          fallback={
            <form onSubmit={handleForgotPassword} class="auth-form">
              <p class="muted" style="margin: 0; font-size: 13.5px; line-height: 1.6;">
                Enter your email and we'll send a reset link if an account exists.
              </p>
              <div>
                <label class="label" for="auth-reset-email">Email</label>
                <input
                  id="auth-reset-email"
                  type="email"
                  class="input"
                  value={loginEmail()}
                  onInput={(e) => setLoginEmail(e.currentTarget.value)}
                  required
                  autocomplete="email"
                />
              </div>
              <Button type="submit" variant="primary" class="btn-block" disabled={isRequestingPasswordReset()}>
                {isRequestingPasswordReset() ? 'Sending…' : 'Send reset link'}
              </Button>
              <button type="button" class="auth-text-btn" onClick={closeForgotPassword}>
                Back to sign in
              </button>
            </form>
          }
        >
          <form onSubmit={handleLogin} class="auth-form">
            <div>
              <label class="label" for="auth-login-email">Email</label>
              <input
                id="auth-login-email"
                type="email"
                class="input"
                value={loginEmail()}
                onInput={(e) => setLoginEmail(e.currentTarget.value)}
                required
                autocomplete="email"
              />
            </div>
            <PasswordField
              id="auth-login-password"
              label="Password"
              value={loginPassword()}
              onInput={setLoginPassword}
              show={showLoginPassword()}
              onToggle={() => setShowLoginPassword((v) => !v)}
              autocomplete="current-password"
            />
            <button type="button" class="auth-text-btn" onClick={openForgotPassword}>
              Forgot password?
            </button>
            <Button type="submit" variant="primary" class="btn-block">
              Sign in
            </Button>
          </form>
        </Show>
      </Show>

      <Show when={tab() === 'register'}>
        <form onSubmit={handleRegister} class="auth-form">
          <div class="auth-name-grid">
            <div>
              <label class="label" for="auth-first-name">First name</label>
              <input
                id="auth-first-name"
                type="text"
                class="input"
                value={regFirstName()}
                onInput={(e) => setRegFirstName(e.currentTarget.value)}
                required
                autocomplete="given-name"
              />
            </div>
            <div>
              <label class="label" for="auth-last-name">Last name</label>
              <input
                id="auth-last-name"
                type="text"
                class="input"
                value={regLastName()}
                onInput={(e) => setRegLastName(e.currentTarget.value)}
                required
                autocomplete="family-name"
              />
            </div>
          </div>
          <div>
            <label class="label" for="auth-register-email">Email</label>
            <input
              id="auth-register-email"
              type="email"
              class="input"
              value={regEmail()}
              onInput={(e) => setRegEmail(e.currentTarget.value)}
              required
              autocomplete="email"
            />
          </div>
          <div>
            <label class="label">Phone number</label>
            <PhoneInput
              onValue={(e164, valid) => {
                setRegPhone(e164);
                setRegPhoneValid(valid);
              }}
              required
            />
          </div>
          <PasswordField
            id="auth-register-password"
            label="Password"
            value={regPassword()}
            onInput={setRegPassword}
            show={showRegPassword()}
            onToggle={() => setShowRegPassword((v) => !v)}
            autocomplete="new-password"
          />
          <PasswordField
            id="auth-confirm-password"
            label="Confirm password"
            value={regConfirmPassword()}
            onInput={setRegConfirmPassword}
            show={showRegConfirmPassword()}
            onToggle={() => setShowRegConfirmPassword((v) => !v)}
            autocomplete="new-password"
          />
          <Button
            type="submit"
            variant="primary"
            class="btn-block"
            disabled={!REGISTRATION_OPEN || !regPhoneValid()}
            title={!REGISTRATION_OPEN ? 'Registration has now closed. Please contact support@fcabl.com with any issues.' : undefined}
          >
            Create account
          </Button>
        </form>
      </Show>

      <style>{`
        .auth-tabs {
          display: flex;
          gap: 20px;
          margin-bottom: 18px;
          border-bottom: 1px solid var(--line);
        }

        .auth-tab {
          position: relative;
          padding: 0 0 10px;
          border: 0;
          background: transparent;
          color: var(--ink-3);
          font-size: 14px;
          font-weight: 500;
          transition: color 150ms ease;
        }

        .auth-tab.active {
          color: var(--ink);
          font-weight: 600;
        }

        .auth-tab.active::after {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          bottom: -1px;
          height: 2px;
          border-radius: 2px;
          background: var(--ink);
        }

        .auth-tab[aria-disabled='true'] {
          color: var(--ink-4);
          cursor: not-allowed;
        }

        .auth-google {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          width: 100%;
          min-height: 44px;
          padding: 10px 14px;
          border: 1px solid var(--line-strong);
          border-radius: 10px;
          background: var(--surface);
          color: var(--ink);
          font-size: 14px;
          font-weight: 500;
          transition: background 150ms ease;
        }

        .auth-google:hover { background: var(--surface-2); }
        .auth-google svg { width: 17px; height: 17px; }

        .auth-divider {
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 16px 0;
          color: var(--ink-4);
          font-size: 11px;
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }

        .auth-divider::before,
        .auth-divider::after {
          content: '';
          flex: 1;
          height: 1px;
          background: var(--line);
        }

        .auth-form {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .auth-name-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .auth-password {
          position: relative;
          display: flex;
          align-items: center;
        }

        .auth-password .input { padding-right: 42px; }

        .auth-password-toggle {
          position: absolute;
          right: 6px;
          top: 50%;
          transform: translateY(-50%);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border: 0;
          border-radius: 7px;
          background: transparent;
          color: var(--ink-3);
        }

        .auth-password-toggle:hover { background: var(--surface-2); }
        .auth-password-toggle svg { width: 16px; height: 16px; }

        .auth-text-btn {
          align-self: flex-start;
          padding: 0;
          border: 0;
          background: transparent;
          color: var(--ink-2);
          font-size: 13px;
          font-weight: 500;
          text-decoration: underline;
          text-underline-offset: 2px;
        }

        .auth-text-btn:hover { color: var(--brand); }

        .auth-message { margin-bottom: 16px; }
      `}</style>
    </Modal>
  );
}
