import { createEffect, createSignal, Show } from 'solid-js';
import Modal from './Modal';
import Button from './Button';
import PhoneInput from './PhoneInput';
import { useAuth } from '@/store/auth';
import { requestPasswordReset } from '@/api/auth';
import { ApiError } from '@/api/client';
import { REGISTRATION_OPEN } from '@/config';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Tab = 'login' | 'register';

const PASSWORD_RESET_SUCCESS_MESSAGE = 'If there is an associated account with the provided email, a link will be sent.';
const PASSWORD_RESET_ERROR_MESSAGE = 'There was an error processing your request. Please contact support@fcabl.com if this persists.';

const inputClass =
  'w-full px-3 py-2.5 rounded-lg text-sm text-white placeholder-white/25 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent transition-all duration-150';
const inputStyle =
  'background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.12); color: #ffffff;';
const passwordInputStyle = `${inputStyle} padding-right: 2.8rem;`;
const passwordToggleButtonStyle =
  'position: absolute; right: 0.4rem; top: 50%; transform: translateY(-50%); display: inline-flex; align-items: center; justify-content: center; width: 2rem; height: 2rem; border: none; border-radius: 6px; background: transparent; color: rgba(255,255,255,0.55); cursor: pointer;';
const labelStyle = 'display: block; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: rgba(255,255,255,0.4); margin-bottom: 0.4rem;';

export default function AuthModal(props: AuthModalProps) {
  const auth = useAuth();
  const [tab, setTab] = createSignal<Tab>('login');
  const [error, setError] = createSignal('');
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
    setError('');
    setMessage('');
    setIsForgotPassword(false);
    setShowLoginPassword(false);
    setShowRegPassword(false);
    setShowRegConfirmPassword(false);
  };

  const resetFeedback = () => {
    setError('');
    setMessage('');
  };

  const openForgotPassword = () => {
    resetFeedback();
    setIsForgotPassword(true);
  };

  const closeForgotPassword = () => {
    resetFeedback();
    setIsForgotPassword(false);
  };

  const capitalizeFirstLetter = (message: string) => {
    if (!message) return message;
    return message.charAt(0).toUpperCase() + message.slice(1);
  };

  const handleLogin = async (e: Event) => {
    e.preventDefault();
    resetFeedback();
    try {
      await auth.login({ email: loginEmail(), password: loginPassword() });
      props.onClose();
    } catch (err) {
      setError(err instanceof ApiError ? capitalizeFirstLetter(err.message) : 'Login failed. Please try again.');
    }
  };

  const handleRegister = async (e: Event) => {
    e.preventDefault();
    resetFeedback();

    if (!regPhoneValid()) {
      setError('Please enter a valid phone number.');
      return;
    }

    if (regPassword() !== regConfirmPassword()) {
      setError('Password confirmation is incorrect. Please make sure both passwords match.');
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
      setError(err instanceof ApiError ? capitalizeFirstLetter(err.message) : 'Registration failed. Please try again.');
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
        setError(PASSWORD_RESET_ERROR_MESSAGE);
      } else {
        setError(err instanceof ApiError ? capitalizeFirstLetter(err.message) : PASSWORD_RESET_ERROR_MESSAGE);
      }
    } finally {
      setIsRequestingPasswordReset(false);
    }
  };

  const handleGoogleSignIn = () => {
    window.location.href = '/api/auth/google';
  };

  return (
    <>
      <style>{`
        .auth-phone-wrap .iti { width: 100%; }
        .auth-phone-wrap .iti__tel-input {
          background: rgba(255,255,255,0.07) !important;
          border: 1px solid rgba(255,255,255,0.12) !important;
          border-radius: 8px !important;
          color: #ffffff !important;
          width: 100%;
          padding: 0.625rem 0.75rem 0.625rem 52px !important;
          font-size: 0.875rem;
          font-family: 'DM Sans', system-ui, sans-serif;
          transition: all 0.15s ease;
        }
        .auth-phone-wrap .iti__tel-input:focus {
          background: rgba(255,255,255,0.10) !important;
          border-color: rgba(212,185,63,0.55) !important;
          box-shadow: 0 0 0 3px rgba(212,185,63,0.12) !important;
          outline: none !important;
        }
        .auth-phone-wrap .iti__tel-input::placeholder {
          color: rgba(255,255,255,0.25) !important;
        }
        .auth-phone-wrap .iti__flag-container {
          background: transparent !important;
        }
        .auth-phone-wrap .iti__selected-dial-code {
          color: rgba(255,255,255,0.65) !important;
          font-size: 0.8rem;
        }
        .auth-phone-wrap .iti__dropdown-content {
          background: #1a3050 !important;
          border: 1px solid rgba(255,255,255,0.12) !important;
          border-radius: 10px !important;
          box-shadow: 0 8px 32px rgba(0,0,0,0.5) !important;
        }
        .auth-phone-wrap .iti__country {
          color: rgba(255,255,255,0.8) !important;
        }
        .auth-phone-wrap .iti__country:hover,
        .auth-phone-wrap .iti__country--highlight {
          background: rgba(212,185,63,0.12) !important;
        }
        .auth-phone-wrap .iti__search-input {
          background: rgba(255,255,255,0.07) !important;
          border-color: rgba(255,255,255,0.12) !important;
          color: #ffffff !important;
          border-radius: 6px !important;
        }
      `}</style>
      <Modal isOpen={props.isOpen} onClose={props.onClose}>
      {/* Tabs */}
      <div style="display: flex; border-bottom: 1px solid rgba(255,255,255,0.10); margin-bottom: 1.25rem;">
        <button
          style={tab() === 'login'
            ? 'flex: 1; padding: 0.6rem; font-size: 0.82rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; border-bottom: 2px solid #d4b93f; color: #d4b93f; background: transparent; transition: all 0.2s; margin-bottom: -1px;'
            : 'flex: 1; padding: 0.6rem; font-size: 0.82rem; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: rgba(255,255,255,0.35); background: transparent; transition: all 0.2s; border-bottom: 2px solid transparent; margin-bottom: -1px;'}
          onClick={() => switchTab('login')}
        >
          Login
        </button>
        <button
          style={REGISTRATION_OPEN
            ? (tab() === 'register'
              ? 'flex: 1; padding: 0.6rem; font-size: 0.82rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; border-bottom: 2px solid #d4b93f; color: #d4b93f; background: transparent; transition: all 0.2s; margin-bottom: -1px;'
              : 'flex: 1; padding: 0.6rem; font-size: 0.82rem; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: rgba(255,255,255,0.35); background: transparent; transition: all 0.2s; border-bottom: 2px solid transparent; margin-bottom: -1px;')
            : 'flex: 1; padding: 0.6rem; font-size: 0.82rem; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: rgba(255,255,255,0.25); background: transparent; transition: all 0.2s; border-bottom: 2px solid transparent; margin-bottom: -1px; cursor: not-allowed;'}
          onClick={() => REGISTRATION_OPEN ? switchTab('register') : setMessage("Registration has now closed. Please contact support@fcabl.com with any issues.")}
        >
          Register
        </button>
      </div>

      <Show when={!isForgotPassword()}>
        {/* Google Sign-In */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 0.75rem; padding: 0.6rem 1rem; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); border-radius: 8px; font-size: 0.85rem; font-weight: 600; color: rgba(255,255,255,0.75); transition: all 0.2s; margin-bottom: 1rem;"
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.10)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.06)')}
        >
          <svg style="width: 1.1rem; height: 1.1rem; flex-shrink: 0;" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
          </svg>
          Sign in with Google
        </button>

        {/* Divider */}
        <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1rem;">
          <div style="flex: 1; height: 1px; background: rgba(255,255,255,0.08);" />
          <span style="font-size: 0.7rem; color: rgba(255,255,255,0.25); text-transform: uppercase; letter-spacing: 0.06em;">or</span>
          <div style="flex: 1; height: 1px; background: rgba(255,255,255,0.08);" />
        </div>
      </Show>

      {/* Error banner */}
      <Show when={error()}>
        <div style="background: rgba(239,68,68,0.10); border: 1px solid rgba(239,68,68,0.25); border-radius: 8px; padding: 0.6rem 0.85rem; font-size: 0.82rem; color: #fca5a5; margin-bottom: 1rem; display: flex; align-items: center; gap: 0.4rem;">
          <svg style="width: 0.9rem; height: 0.9rem; flex-shrink: 0;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10" stroke-width="2" />
            <line x1="12" y1="8" x2="12" y2="12" stroke-width="2" stroke-linecap="round" />
            <line x1="12" y1="16" x2="12.01" y2="16" stroke-width="2" stroke-linecap="round" />
          </svg>
          {error()}
        </div>
      </Show>

      <Show when={message()}>
        <div style="background: rgba(34,197,94,0.10); border: 1px solid rgba(34,197,94,0.25); border-radius: 8px; padding: 0.6rem 0.85rem; font-size: 0.82rem; color: #bbf7d0; margin-bottom: 1rem; display: flex; align-items: center; gap: 0.4rem; line-height: 1.5;">
          <svg style="width: 0.9rem; height: 0.9rem; flex-shrink: 0;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
          </svg>
          {message()}
        </div>
      </Show>

      {/* Login form */}
      <Show when={tab() === 'login'}>
        <Show
          when={!isForgotPassword()}
          fallback={
            <form onSubmit={handleForgotPassword} class="space-y-4">
              <p style="font-size: 0.82rem; line-height: 1.5; color: rgba(255,255,255,0.55); margin-bottom: 0.15rem;">
                Enter your email and we will send a reset link if an account exists.
              </p>
              <div>
                <label style={labelStyle}>Email</label>
                <input
                  type="email"
                  class={inputClass}
                  style={inputStyle}
                  value={loginEmail()}
                  onInput={(e) => setLoginEmail(e.currentTarget.value)}
                  required
                  autocomplete="email"
                />
              </div>
              <Button type="submit" variant="primary" class="w-full" disabled={isRequestingPasswordReset()}>
                {isRequestingPasswordReset() ? 'Sending...' : 'Send Reset Link'}
              </Button>
              <button
                type="button"
                onClick={closeForgotPassword}
                style="width: 100%; background: transparent; border: none; padding: 0; font-size: 0.82rem; font-weight: 600; color: rgba(255,255,255,0.55); text-decoration: underline; cursor: pointer;"
              >
                Back to Login
              </button>
            </form>
          }
        >
          <form onSubmit={handleLogin} class="space-y-4">
            <div>
              <label style={labelStyle}>Email</label>
              <input
                type="email"
                class={inputClass}
                style={inputStyle}
                value={loginEmail()}
                onInput={(e) => setLoginEmail(e.currentTarget.value)}
                required
                autocomplete="email"
              />
            </div>
            <div>
              <label style={labelStyle}>Password</label>
              <div style="position: relative;">
                <input
                  type={showLoginPassword() ? 'text' : 'password'}
                  class={inputClass}
                  style={passwordInputStyle}
                  value={loginPassword()}
                  onInput={(e) => setLoginPassword(e.currentTarget.value)}
                  required
                  autocomplete="current-password"
                />
                <button
                  type="button"
                  style={passwordToggleButtonStyle}
                  onClick={() => setShowLoginPassword((current) => !current)}
                  aria-label={showLoginPassword() ? 'Hide password' : 'Show password'}
                  aria-pressed={showLoginPassword()}
                >
                  <Show
                    when={!showLoginPassword()}
                    fallback={
                      <svg style="width: 1rem; height: 1rem;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="m4 4 16 16" />
                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 11 7 11 7a13.16 13.16 0 0 1-2.1 2.95" />
                        <path d="M6.61 6.61A13.53 13.53 0 0 0 1 12s4 7 11 7a10.44 10.44 0 0 0 5.27-1.42" />
                      </svg>
                    }
                  >
                    <svg style="width: 1rem; height: 1rem;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </Show>
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={openForgotPassword}
              style="background: transparent; border: none; padding: 0; margin-top: -0.25rem; font-size: 0.8rem; font-weight: 600; color: rgba(255,255,255,0.55); text-decoration: underline; cursor: pointer;"
            >
              Forgot Password?
            </button>
            <Button type="submit" variant="primary" class="w-full">
              Sign In
            </Button>
          </form>
        </Show>
      </Show>

      {/* Register form */}
      <Show when={tab() === 'register'}>
        <form onSubmit={handleRegister} class="space-y-4">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label style={labelStyle}>First name</label>
              <input
                type="text"
                class={inputClass}
                style={inputStyle}
                value={regFirstName()}
                onInput={(e) => setRegFirstName(e.currentTarget.value)}
                required
                autocomplete="given-name"
              />
            </div>
            <div>
              <label style={labelStyle}>Last name</label>
              <input
                type="text"
                class={inputClass}
                style={inputStyle}
                value={regLastName()}
                onInput={(e) => setRegLastName(e.currentTarget.value)}
                required
                autocomplete="family-name"
              />
            </div>
          </div>
          <div>
            <label style={labelStyle}>Email</label>
            <input
              type="email"
              class={inputClass}
              style={inputStyle}
              value={regEmail()}
              onInput={(e) => setRegEmail(e.currentTarget.value)}
              required
              autocomplete="email"
            />
          </div>
          <div class="auth-phone-wrap">
            <label style={labelStyle}>Phone number</label>
            <PhoneInput
              onValue={(e164, valid) => {
                setRegPhone(e164);
                setRegPhoneValid(valid);
              }}
              required
            />
          </div>
          <div>
            <label style={labelStyle}>Password</label>
            <div style="position: relative;">
              <input
                type={showRegPassword() ? 'text' : 'password'}
                class={inputClass}
                style={passwordInputStyle}
                value={regPassword()}
                onInput={(e) => setRegPassword(e.currentTarget.value)}
                required
                autocomplete="new-password"
              />
              <button
                type="button"
                style={passwordToggleButtonStyle}
                onClick={() => setShowRegPassword((current) => !current)}
                aria-label={showRegPassword() ? 'Hide password' : 'Show password'}
                aria-pressed={showRegPassword()}
              >
                <Show
                  when={!showRegPassword()}
                  fallback={
                    <svg style="width: 1rem; height: 1rem;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="m4 4 16 16" />
                      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 11 7 11 7a13.16 13.16 0 0 1-2.1 2.95" />
                      <path d="M6.61 6.61A13.53 13.53 0 0 0 1 12s4 7 11 7a10.44 10.44 0 0 0 5.27-1.42" />
                    </svg>
                  }
                >
                  <svg style="width: 1rem; height: 1rem;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </Show>
              </button>
            </div>
          </div>
          <div>
            <label style={labelStyle}>Confirm password</label>
            <div style="position: relative;">
              <input
                type={showRegConfirmPassword() ? 'text' : 'password'}
                class={inputClass}
                style={passwordInputStyle}
                value={regConfirmPassword()}
                onInput={(e) => setRegConfirmPassword(e.currentTarget.value)}
                required
                autocomplete="new-password"
              />
              <button
                type="button"
                style={passwordToggleButtonStyle}
                onClick={() => setShowRegConfirmPassword((current) => !current)}
                aria-label={showRegConfirmPassword() ? 'Hide password confirmation' : 'Show password confirmation'}
                aria-pressed={showRegConfirmPassword()}
              >
                <Show
                  when={!showRegConfirmPassword()}
                  fallback={
                    <svg style="width: 1rem; height: 1rem;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="m4 4 16 16" />
                      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 11 7 11 7a13.16 13.16 0 0 1-2.1 2.95" />
                      <path d="M6.61 6.61A13.53 13.53 0 0 0 1 12s4 7 11 7a10.44 10.44 0 0 0 5.27-1.42" />
                    </svg>
                  }
                >
                  <svg style="width: 1rem; height: 1rem;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </Show>
              </button>
            </div>
          </div>
          <Button type="submit" variant="primary" class="w-full" disabled={!REGISTRATION_OPEN || !regPhoneValid()} title={!REGISTRATION_OPEN ? "Registration has now closed. Please contact support@fcabl.com with any issues." : undefined}>
            Create Account
          </Button>
        </form>
      </Show>
    </Modal>
    </>
  );
}
