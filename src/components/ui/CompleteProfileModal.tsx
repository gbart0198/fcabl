import { createSignal, Show } from 'solid-js';
import Modal from './Modal';
import Button from './Button';
import PhoneInput from './PhoneInput';
import { useAuth } from '@/store/auth';
import { updateProfile } from '@/api/profile';
import { ApiError } from '@/api/client';

const inputClass =
  'w-full px-3 py-2.5 rounded-lg text-sm text-white placeholder-white/25 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent transition-all duration-150';
const inputStyle =
  'background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.12); color: #ffffff;';
const labelStyle = 'display: block; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: rgba(255,255,255,0.4); margin-bottom: 0.4rem;';

export default function CompleteProfileModal() {
  const auth = useAuth();
  const [error, setError] = createSignal('');
  const [loading, setLoading] = createSignal(false);

  const u = () => auth.user()!;

  const [firstName, setFirstName] = createSignal(u().firstName ?? '');
  const [lastName, setLastName] = createSignal(u().lastName ?? '');
  const [phoneNumber, setPhoneNumber] = createSignal('');
  const [phoneValid, setPhoneValid] = createSignal(false);

  const needsFirstName = () => !u().firstName?.trim();
  const needsLastName = () => !u().lastName?.trim();
  const needsPhone = () => !u().phoneNumber?.trim();

  const canSubmit = () => {
    if (loading()) return false;
    if (needsFirstName() && !firstName().trim()) return false;
    if (needsLastName() && !lastName().trim()) return false;
    if (needsPhone() && !phoneValid()) return false;
    return true;
  };

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    setError('');

    if (needsPhone() && !phoneValid()) {
      setError('Please enter a valid phone number.');
      return;
    }

    setLoading(true);
    try {
      const payload: Record<string, string> = {};
      if (needsFirstName()) payload.firstName = firstName().trim();
      if (needsLastName()) payload.lastName = lastName().trim();
      if (needsPhone()) payload.phoneNumber = phoneNumber();

      await updateProfile(u().id, payload);
      auth.updateUser({ ...u(), ...payload });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        .cpm-phone-wrap .iti { width: 100%; }
        .cpm-phone-wrap .iti__tel-input {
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
        .cpm-phone-wrap .iti__tel-input:focus {
          background: rgba(255,255,255,0.10) !important;
          border-color: rgba(212,185,63,0.55) !important;
          box-shadow: 0 0 0 3px rgba(212,185,63,0.12) !important;
          outline: none !important;
        }
        .cpm-phone-wrap .iti__tel-input::placeholder {
          color: rgba(255,255,255,0.25) !important;
        }
        .cpm-phone-wrap .iti__flag-container {
          background: transparent !important;
        }
        .cpm-phone-wrap .iti__selected-dial-code {
          color: rgba(255,255,255,0.65) !important;
          font-size: 0.8rem;
        }
        .cpm-phone-wrap .iti__dropdown-content {
          background: #1a3050 !important;
          border: 1px solid rgba(255,255,255,0.12) !important;
          border-radius: 10px !important;
          box-shadow: 0 8px 32px rgba(0,0,0,0.5) !important;
        }
        .cpm-phone-wrap .iti__country {
          color: rgba(255,255,255,0.8) !important;
        }
        .cpm-phone-wrap .iti__country:hover,
        .cpm-phone-wrap .iti__country--highlight {
          background: rgba(212,185,63,0.12) !important;
        }
        .cpm-phone-wrap .iti__search-input {
          background: rgba(255,255,255,0.07) !important;
          border-color: rgba(255,255,255,0.12) !important;
          color: #ffffff !important;
          border-radius: 6px !important;
        }
      `}</style>
      <Modal isOpen onClose={() => {}}>
      <div style="margin-bottom: 1.25rem;">
        <h2 style="font-family: 'Barlow Condensed', sans-serif; font-size: 1.4rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #ffffff; margin-bottom: 0.3rem;">
          Complete your profile
        </h2>
        <p style="font-size: 0.82rem; color: rgba(255,255,255,0.4);">
          Please fill in the missing details before continuing.
        </p>
      </div>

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

      <form onSubmit={handleSubmit} class="space-y-4">
        <Show when={needsFirstName()}>
          <div>
            <label style={labelStyle}>First name</label>
            <input
              type="text"
              class={inputClass}
              style={inputStyle}
              value={firstName()}
              onInput={(e) => setFirstName(e.currentTarget.value)}
              placeholder="John"
              required
            />
          </div>
        </Show>

        <Show when={needsLastName()}>
          <div>
            <label style={labelStyle}>Last name</label>
            <input
              type="text"
              class={inputClass}
              style={inputStyle}
              value={lastName()}
              onInput={(e) => setLastName(e.currentTarget.value)}
              placeholder="Doe"
              required
            />
          </div>
        </Show>

        <Show when={needsPhone()}>
          <div class="cpm-phone-wrap">
            <label style={labelStyle}>Phone number</label>
            <PhoneInput
              class={inputClass}
              onValue={(e164, valid) => {
                setPhoneNumber(e164);
                setPhoneValid(valid);
              }}
              required
            />
          </div>
        </Show>

        <Button type="submit" class="w-full" disabled={!canSubmit()}>
          {loading() ? 'Saving...' : 'Save and continue'}
        </Button>
      </form>
    </Modal>
    </>
  );
}
