import { createSignal, Show } from 'solid-js';
import Modal from './Modal';
import Button from './Button';
import PhoneInput from './PhoneInput';
import { useAuth } from '@/store/auth';
import { updateProfile } from '@/api/profile';
import { ApiError } from '@/api/client';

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

      // 204 No Content — merge the submitted fields into the current user locally
      auth.updateUser({ ...u(), ...payload });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent';
  const labelClass = 'block text-sm font-medium text-gray-700 mb-1';

  return (
    <Modal isOpen onClose={() => {}}>
      <div class="mb-6">
        <h2 class="text-xl font-bold text-primary mb-1">Complete your profile</h2>
        <p class="text-sm text-gray-500">
          Please fill in the missing details before continuing.
        </p>
      </div>

      <Show when={error()}>
        <p class="text-sm text-red-600 mb-4">{error()}</p>
      </Show>

      <form onSubmit={handleSubmit} class="space-y-4">
        <Show when={needsFirstName()}>
          <div>
            <label class={labelClass}>First name</label>
            <input
              type="text"
              class={inputClass}
              value={firstName()}
              onInput={(e) => setFirstName(e.currentTarget.value)}
              placeholder="John"
              required
            />
          </div>
        </Show>

        <Show when={needsLastName()}>
          <div>
            <label class={labelClass}>Last name</label>
            <input
              type="text"
              class={inputClass}
              value={lastName()}
              onInput={(e) => setLastName(e.currentTarget.value)}
              placeholder="Doe"
              required
            />
          </div>
        </Show>

        <Show when={needsPhone()}>
          <div>
            <label class={labelClass}>Phone number</label>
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
  );
}
