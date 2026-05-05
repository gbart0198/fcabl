import { Component, createEffect, createResource, createSignal, Show } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { useAuth } from '@/store/auth';
import { partialUpdateProfile } from '@/api/profile';
import { createCheckoutSession } from '@/api/payment';
import { fetchTeam } from '@/api/teams';
import { ApiError } from '@/api/client';
import Modal from '@/components/ui/Modal';
import PhoneInput from '@/components/ui/PhoneInput';
import Button from '@/components/ui/Button';
import CompleteProfileModal from '@/components/ui/CompleteProfileModal';

// ─── SVG Icons ────────────────────────────────────────────────────────────────

const IconUser = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
);

const IconMail = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m2 7 10 7 10-7" />
    </svg>
);

const IconPhone = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.07 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 21 16.92z" />
    </svg>
);

const IconPencil = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
);

const IconCheck = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <polyline points="20 6 9 17 4 12" />
    </svg>
);

const IconX = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
);

// ─── Component ────────────────────────────────────────────────────────────────

const Profile: Component = () => {
    const auth = useAuth();
    const navigate = useNavigate();
    const isProfileReady = () => !auth.isAuthLoading() && auth.isAuthenticated() && auth.user() != null;

    createEffect(() => {
        if (!auth.isAuthLoading() && !auth.isAuthenticated()) navigate('/');
    });

    const u = () => auth.user()!;

    const [editing, setEditing] = createSignal(false);
    const [firstName, setFirstName] = createSignal('');
    const [lastName, setLastName] = createSignal('');
    const [phoneNumber, setPhoneNumber] = createSignal('');
    const [phoneValid, setPhoneValid] = createSignal(false);
    const [loading, setLoading] = createSignal(false);
    const [error, setError] = createSignal('');
    const [success, setSuccess] = createSignal(false);
    const [isResendingVerification, setIsResendingVerification] = createSignal(false);
    const [verificationMessage, setVerificationMessage] = createSignal('');
    const [verificationError, setVerificationError] = createSignal('');
    const [isCreatingCheckoutSession, setIsCreatingCheckoutSession] = createSignal(false);
    const [paymentError, setPaymentError] = createSignal('');
    const [isPaymentModalOpen, setIsPaymentModalOpen] = createSignal(false);
    const [paymentAmount, setPaymentAmount] = createSignal('');
    const [paymentModalError, setPaymentModalError] = createSignal('');
    const [isCompleteProfileModalOpen, setIsCompleteProfileModalOpen] = createSignal(false);

    const [team] = createResource(
        () => u()?.teamId ?? undefined,
        (teamId) => fetchTeam(teamId),
    );

    const isProfileComplete = () => auth.isUserProfileComplete(u());

    createEffect(() => {
        if (!auth.isAuthenticated()) return;

        const shouldOpen = auth.consumeOpenCompleteProfileModalRequest();
        if (shouldOpen && !isProfileComplete()) {
            setIsCompleteProfileModalOpen(true);
        }
    });

    const openCompleteProfileModal = () => {
        if (isProfileComplete()) return;
        setIsCompleteProfileModalOpen(true);
    };

    const closeCompleteProfileModal = () => {
        setIsCompleteProfileModalOpen(false);
    };

    const enterEdit = () => {
        setFirstName(u()?.firstName ?? '');
        setLastName(u()?.lastName ?? '');
        setPhoneNumber(u()?.phoneNumber ?? '');
        setPhoneValid(false);
        setError('');
        setSuccess(false);
        setEditing(true);
    };

    const cancelEdit = () => {
        setError('');
        setEditing(false);
    };

    const canSubmit = () => {
        if (loading()) return false;
        if (!firstName().trim()) return false;
        if (!lastName().trim()) return false;
        if (!phoneValid()) return false;
        return true;
    };

    const handleSubmit = async (e: Event) => {
        e.preventDefault();
        setError('');

        if (!phoneValid()) {
            setError('Please enter a valid phone number.');
            return;
        }

        setLoading(true);
        try {
            const payload = {
                firstName: firstName().trim(),
                lastName: lastName().trim(),
                phoneNumber: phoneNumber(),
            };

            await partialUpdateProfile(u().id, payload);
            auth.updateUser({ ...u(), ...payload });
            setSuccess(true);
            setEditing(false);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Failed to save profile. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleResendVerification = async () => {
        if (isResendingVerification()) return;

        setIsResendingVerification(true);
        setVerificationMessage('');
        setVerificationError('');

        try {
            const message = await auth.requestVerificationEmail();
            setVerificationMessage(message);
        } catch (err) {
            setVerificationError(err instanceof ApiError ? err.message : 'Unable to resend verification email.');
        } finally {
            setIsResendingVerification(false);
        }
    };

    const handlePayNow = async () => {
        setPaymentError('');
        setPaymentModalError('');
        setPaymentAmount('');
        setIsPaymentModalOpen(true);
    };

    const closePaymentModal = () => {
        if (isCreatingCheckoutSession()) return;
        setIsPaymentModalOpen(false);
        setPaymentAmount('');
        setPaymentModalError('');
    };

    const remainingFeeCents = () => u()?.feeRemainder ?? 0;

    const paymentAmountCents = () => {
        const trimmed = paymentAmount().trim();
        if (!trimmed) return null;

        const normalized = trimmed.replace(/[$,\s]/g, '');
        if (!/^\d+(\.\d{0,2})?$/.test(normalized)) return null;

        const amount = Number(normalized);
        if (!Number.isFinite(amount)) return null;

        return Math.round(amount * 100);
    };

    const paymentAmountError = () => {
        const trimmed = paymentAmount().trim();
        if (!trimmed) return 'Enter an amount between $1.00 and your remaining balance.';

        const cents = paymentAmountCents();
        if (cents == null) return 'Enter a valid dollar amount with up to two decimal places.';
        if (cents < 100) return 'Minimum payment is $1.00.';
        if (cents > remainingFeeCents()) return 'Amount cannot exceed your remaining balance.';
        return '';
    };

    const canProceedToStripe = () => !paymentAmountError() && !isCreatingCheckoutSession();

    const handleProceedToStripe = async () => {
        if (isCreatingCheckoutSession()) return;

        const amount = paymentAmountCents();
        const amountError = paymentAmountError();
        if (amount == null || amountError) {
            setPaymentModalError('');
            return;
        }

        setPaymentError('');
        setPaymentModalError('');
        setIsCreatingCheckoutSession(true);

        try {
            const checkoutSession = await createCheckoutSession({
                idempotencyKey: crypto.randomUUID(),
                amount,
            });

            if (!checkoutSession.checkoutUrl) {
                throw new Error('Missing Stripe checkout URL.');
            }

            window.location.href = checkoutSession.checkoutUrl;
        } catch (err) {
            const message = err instanceof ApiError ? err.message : 'Unable to start payment checkout. Please try again.';
            setPaymentError(message);
            setPaymentModalError(message);
        } finally {
            setIsCreatingCheckoutSession(false);
        }
    };

    // Derive initials from the user object
    const initials = () => {
        const user = u();
        if (!user) return '?';
        const f = user.firstName?.charAt(0)?.toUpperCase() ?? '';
        const l = user.lastName?.charAt(0)?.toUpperCase() ?? '';
        return (f + l) || (user.email?.charAt(0)?.toUpperCase() ?? '?');
    };

    const fullName = () => {
        const user = u();
        if (!user) return '';
        const parts = [user.firstName, user.lastName].filter(Boolean);
        return parts.length > 0 ? parts.join(' ') : user.email;
    };

    const formatCents = (cents: number) => `$${(cents / 100).toFixed(2)}`;

    const inputClass =
        'profile-input w-full px-3 py-2.5 rounded-lg text-sm text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent transition-all duration-150';
    const labelClass = 'block text-xs font-semibold uppercase tracking-widest mb-1.5 profile-label';

    return (
        <>
            <style>{`
        .profile-page {
          min-height: calc(100vh - 130px);
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding: 3rem 1.5rem 4rem;
          font-family: 'DM Sans', system-ui, sans-serif;
        }

        .profile-content {
          width: 100%;
          max-width: 560px;
          animation: profileEntrance 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        @keyframes profileEntrance {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        .profile-header {
          padding-bottom: 1.75rem;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          display: flex;
          align-items: center;
          gap: 1.25rem;
          margin-bottom: 0.25rem;
        }

        .profile-avatar {
          width: 72px;
          height: 72px;
          min-width: 72px;
          background: linear-gradient(135deg, #d4b93f 0%, #b4992f 100%);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.75rem;
          font-weight: 700;
          color: #0d1f33;
          letter-spacing: 0.02em;
          box-shadow: 0 4px 16px rgba(212, 185, 63, 0.35);
          flex-shrink: 0;
        }

        .profile-name {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.65rem;
          font-weight: 700;
          color: #ffffff;
          letter-spacing: 0.02em;
          line-height: 1.15;
          text-transform: uppercase;
        }

        .profile-email-sub {
          font-size: 0.8rem;
          color: rgba(255, 255, 255, 0.45);
          margin-top: 0.2rem;
          font-weight: 400;
        }

        .profile-edit-btn {
          margin-left: auto;
          flex-shrink: 0;
          background: rgba(212, 185, 63, 0.12);
          border: 1px solid rgba(212, 185, 63, 0.3);
          color: #d4b93f;
          border-radius: 8px;
          padding: 0.4rem 0.75rem;
          font-size: 0.75rem;
          font-weight: 600;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 0.35rem;
          transition: all 0.2s ease;
          font-family: 'DM Sans', system-ui, sans-serif;
        }

        .profile-edit-btn:hover {
          background: rgba(212, 185, 63, 0.22);
          border-color: rgba(212, 185, 63, 0.55);
          box-shadow: 0 0 12px rgba(212, 185, 63, 0.15);
        }

        .profile-body {
          padding-top: 0.5rem;
        }

        .profile-field-row {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1rem 0;
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
        }

        .profile-remaining-fees-content {
          display: flex;
          align-items: center;
          gap: 1rem;
          flex: 1;
          min-width: 0;
        }

        .profile-field-row.profile-field-row-highlight {
          margin-top: 0.75rem;
          margin-left: -1rem;
          margin-right: -1rem;
          padding: 1rem;
          align-items: center;
          justify-content: center;
          min-height: 88px;
          border: 1px solid rgba(212, 185, 63, 0.24);
          border-radius: 12px;
          background: linear-gradient(135deg, rgba(212, 185, 63, 0.12), rgba(212, 185, 63, 0.05));
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.14);
        }

        .profile-field-row.profile-field-row-highlight:last-child {
          padding-bottom: 1rem;
        }

        .profile-field-row.profile-field-row-highlight.is-settled {
          border-color: rgba(34, 197, 94, 0.28);
          background: linear-gradient(135deg, rgba(34, 197, 94, 0.14), rgba(34, 197, 94, 0.06));
        }

        .profile-field-row.profile-field-row-highlight.is-settled .profile-field-icon {
          background: rgba(34, 197, 94, 0.12);
          border-color: rgba(34, 197, 94, 0.24);
          color: #86efac;
        }

        .profile-field-row.profile-field-row-highlight.profile-field-row-incomplete {
          border-color: rgba(245, 158, 11, 0.32);
          background: linear-gradient(135deg, rgba(245, 158, 11, 0.14), rgba(245, 158, 11, 0.06));
        }

        .profile-field-row.profile-field-row-highlight.profile-field-row-incomplete .profile-field-icon {
          background: rgba(245, 158, 11, 0.12);
          border-color: rgba(245, 158, 11, 0.24);
          color: #fcd34d;
        }

        .profile-field-row.profile-field-row-highlight.profile-field-row-incomplete .profile-field-value.profile-field-value-highlight {
          color: #fde68a;
        }

        .profile-pay-now-btn {
          margin-left: auto;
          padding: 0.7rem 1rem;
          white-space: nowrap;
        }

        .profile-payment-modal-copy {
          color: rgba(255, 255, 255, 0.72);
          font-size: 0.95rem;
          line-height: 1.6;
          margin-bottom: 1.25rem;
        }

        .profile-payment-modal-label {
          display: block;
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.45);
          margin-bottom: 0.45rem;
        }

        .profile-payment-modal-label-row {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 0.75rem;
          margin-bottom: 0.45rem;
        }

        .profile-payment-modal-balance {
          margin-left: auto;
          font-size: 0.78rem;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.62);
          text-align: right;
          white-space: nowrap;
        }

        .profile-payment-modal-input-wrap {
          position: relative;
        }

        .profile-payment-modal-currency {
          position: absolute;
          left: 0.95rem;
          top: 50%;
          transform: translateY(-50%);
          font-size: 1rem;
          font-weight: 700;
          color: rgba(255, 255, 255, 0.72);
          pointer-events: none;
        }

        .profile-payment-modal-input {
          width: 100%;
          background: rgba(255, 255, 255, 0.07);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 10px;
          color: #ffffff;
          padding: 0.85rem 0.95rem 0.85rem 2rem;
          font-size: 1rem;
          transition: all 0.15s ease;
        }

        .profile-payment-modal-input:focus {
          outline: none;
          border-color: rgba(212, 185, 63, 0.55);
          box-shadow: 0 0 0 3px rgba(212, 185, 63, 0.12);
          background: rgba(255, 255, 255, 0.1);
        }

        .profile-payment-modal-hint {
          margin-top: 0.55rem;
          font-size: 0.82rem;
          color: rgba(255, 255, 255, 0.55);
        }

        .profile-payment-modal-validation {
          margin-top: 0.9rem;
          border-radius: 10px;
          padding: 0.7rem 0.85rem;
          font-size: 0.82rem;
          line-height: 1.45;
          background: rgba(212, 185, 63, 0.1);
          border: 1px solid rgba(212, 185, 63, 0.22);
          color: #fde68a;
        }

        .profile-payment-modal-actions {
          display: flex;
          gap: 0.75rem;
          margin-top: 1.25rem;
        }

        .profile-payment-modal-actions > * {
          flex: 1;
        }

        .profile-field-row:last-child {
          border-bottom: none;
          padding-bottom: 0;
        }

        .profile-field-row:first-child {
          padding-top: 0.75rem;
        }

        .profile-field-icon {
          width: 34px;
          height: 34px;
          min-width: 34px;
          background: rgba(212, 185, 63, 0.10);
          border: 1px solid rgba(212, 185, 63, 0.18);
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #d4b93f;
        }

        .profile-field-label {
          font-size: 0.7rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: rgba(255, 255, 255, 0.35);
          margin-bottom: 0.15rem;
        }

        .profile-field-value {
          font-size: 0.92rem;
          color: rgba(255, 255, 255, 0.88);
          font-weight: 400;
        }

        .profile-field-value.profile-field-value-highlight {
          color: #f6e18d;
          font-weight: 700;
          letter-spacing: 0.01em;
        }

        .profile-field-row.profile-field-row-highlight.is-settled .profile-field-value.profile-field-value-highlight {
          color: #86efac;
        }

        .profile-field-empty {
          font-size: 0.88rem;
          color: rgba(255, 255, 255, 0.22);
          font-style: italic;
        }

        /* Edit mode */
        .profile-form-section {
          padding-top: 1.5rem;
        }

        .profile-form-title {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.1rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: rgba(255, 255, 255, 0.55);
          margin-bottom: 1.25rem;
        }

        .profile-input {
          background: rgba(255, 255, 255, 0.07);
          border: 1px solid rgba(255, 255, 255, 0.12);
          color: #ffffff;
        }

        .profile-input::placeholder {
          color: rgba(255, 255, 255, 0.25);
        }

        .profile-input:focus {
          background: rgba(255, 255, 255, 0.10);
          border-color: rgba(212, 185, 63, 0.55);
          box-shadow: 0 0 0 3px rgba(212, 185, 63, 0.12);
        }

        .profile-label {
          color: rgba(255, 255, 255, 0.4);
        }

        .profile-actions {
          display: flex;
          gap: 0.75rem;
          margin-top: 1.5rem;
          padding-top: 1.25rem;
          border-top: 1px solid rgba(255, 255, 255, 0.07);
        }

        .profile-btn-save {
          flex: 1;
          background: linear-gradient(135deg, #d4b93f 0%, #b4992f 100%);
          color: #0d1f33;
          border: none;
          border-radius: 10px;
          padding: 0.7rem 1.25rem;
          font-size: 0.875rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          cursor: pointer;
          font-family: 'DM Sans', system-ui, sans-serif;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
        }

        .profile-btn-save:hover:not(:disabled) {
          background: linear-gradient(135deg, #e4c94f 0%, #c4a93f 100%);
          box-shadow: 0 4px 16px rgba(212, 185, 63, 0.35);
          transform: translateY(-1px);
        }

        .profile-btn-save:disabled {
          opacity: 0.4;
          cursor: not-allowed;
          transform: none;
        }

        .profile-btn-cancel {
          flex: 1;
          background: rgba(255, 255, 255, 0.06);
          color: rgba(255, 255, 255, 0.65);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 10px;
          padding: 0.7rem 1.25rem;
          font-size: 0.875rem;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          cursor: pointer;
          font-family: 'DM Sans', system-ui, sans-serif;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
        }

        .profile-btn-cancel:hover {
          background: rgba(255, 255, 255, 0.10);
          color: rgba(255, 255, 255, 0.85);
          border-color: rgba(255, 255, 255, 0.22);
        }

        .profile-banner {
          border-radius: 10px;
          padding: 0.75rem 1rem;
          font-size: 0.82rem;
          font-weight: 500;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          animation: bannerIn 0.3s ease both;
        }

        @keyframes bannerIn {
          from { opacity: 0; transform: translateY(-6px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        .profile-banner-success {
          background: rgba(34, 197, 94, 0.12);
          border: 1px solid rgba(34, 197, 94, 0.28);
          color: #86efac;
        }

        .profile-banner-error {
          background: rgba(239, 68, 68, 0.12);
          border: 1px solid rgba(239, 68, 68, 0.28);
          color: #fca5a5;
        }

        .profile-payment-error {
          margin-top: 0.75rem;
        }

        .profile-banner-warning {
          margin-top: 0.9rem;
          background: rgba(212, 185, 63, 0.1);
          border: 1px solid rgba(212, 185, 63, 0.24);
          color: #fde68a;
          align-items: flex-start;
          justify-content: space-between;
          gap: 0.9rem;
        }

        .profile-banner-warning__body {
          display: flex;
          align-items: flex-start;
          gap: 0.5rem;
          flex: 1;
          min-width: 0;
        }

        .profile-banner-warning__copy {
          display: flex;
          flex-direction: column;
          gap: 0.2rem;
          min-width: 0;
        }

        .profile-banner-warning__title {
          font-size: 0.8rem;
          font-weight: 700;
          letter-spacing: 0.03em;
          text-transform: uppercase;
        }

        .profile-banner-warning__text {
          color: rgba(253, 230, 138, 0.82);
          line-height: 1.45;
        }

        .profile-banner-warning__feedback {
          font-size: 0.76rem;
          line-height: 1.35;
        }

        .profile-banner-warning__feedback.success {
          color: #86efac;
        }

        .profile-banner-warning__feedback.error {
          color: #fca5a5;
        }

        .profile-verify-btn {
          flex-shrink: 0;
          align-self: center;
          background: rgba(212, 185, 63, 0.16);
          border: 1px solid rgba(212, 185, 63, 0.3);
          color: #fde68a;
          border-radius: 999px;
          padding: 0.45rem 0.8rem;
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .profile-verify-btn:hover:not(:disabled) {
          background: rgba(212, 185, 63, 0.24);
          border-color: rgba(212, 185, 63, 0.45);
        }

        .profile-verify-btn:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        /* iti (phone input) dark overrides */
        .profile-page .iti {
          width: 100%;
        }

        .profile-page .iti__tel-input {
          background: rgba(255, 255, 255, 0.07) !important;
          border: 1px solid rgba(255, 255, 255, 0.12) !important;
          border-radius: 8px !important;
          color: #ffffff !important;
          width: 100%;
          padding: 0.625rem 0.75rem 0.625rem 52px !important;
          font-size: 0.875rem;
          font-family: 'DM Sans', system-ui, sans-serif;
          transition: all 0.15s ease;
        }

        .profile-page .iti__tel-input:focus {
          background: rgba(255, 255, 255, 0.10) !important;
          border-color: rgba(212, 185, 63, 0.55) !important;
          box-shadow: 0 0 0 3px rgba(212, 185, 63, 0.12) !important;
          outline: none !important;
        }

        .profile-page .iti__tel-input::placeholder {
          color: rgba(255, 255, 255, 0.25) !important;
        }

        .profile-page .iti__flag-container {
          background: transparent !important;
        }

        .profile-page .iti__selected-dial-code {
          color: rgba(255, 255, 255, 0.65) !important;
          font-size: 0.8rem;
        }

        .profile-page .iti__dropdown-content {
          background: #1a3050 !important;
          border: 1px solid rgba(255, 255, 255, 0.12) !important;
          border-radius: 10px !important;
          box-shadow: 0 8px 32px rgba(0,0,0,0.5) !important;
        }

        .profile-page .iti__country {
          color: rgba(255, 255, 255, 0.8) !important;
        }

        .profile-page .iti__country:hover,
        .profile-page .iti__country--highlight {
          background: rgba(212, 185, 63, 0.12) !important;
        }

        .profile-page .iti__search-input {
          background: rgba(255, 255, 255, 0.07) !important;
          border-color: rgba(255, 255, 255, 0.12) !important;
          color: #ffffff !important;
          border-radius: 6px !important;
        }

        @media (max-width: 640px) {
          .profile-field-row.profile-field-row-highlight {
            flex-direction: column;
            align-items: stretch;
            justify-content: center;
            gap: 0.85rem;
          }

          .profile-pay-now-btn {
            margin-left: 0;
            width: 100%;
            justify-content: center;
          }

          .profile-payment-modal-actions {
            flex-direction: column;
          }

          .profile-payment-modal-label-row {
            flex-direction: column;
            align-items: flex-start;
            gap: 0.3rem;
          }

          .profile-payment-modal-balance {
            margin-left: 0;
            text-align: left;
            white-space: normal;
          }
        }
      `}</style>

            <Show when={isProfileReady()}>
                <div class="profile-page">
                    <div class="profile-content">

                    {/* ── Header ─────────────────────────────────────────────────── */}
                    <div class="profile-header">
                        <div class="profile-avatar">{initials()}</div>
                        <div style="flex: 1; min-width: 0;">
                            <div class="profile-name">{fullName()}</div>
                            <div class="profile-email-sub">{u()?.email}</div>
                        </div>
                        <Show when={!editing()}>
                            <button class="profile-edit-btn" onClick={enterEdit}>
                                <IconPencil />
                                Edit
                            </button>
                        </Show>
                    </div>

                    <Show when={u()?.emailVerified === false}>
                        <div class="profile-banner profile-banner-warning">
                            <div class="profile-banner-warning__body">
                                <IconMail />
                                <div class="profile-banner-warning__copy">
                                    <div class="profile-banner-warning__title">Email Not Verified</div>
                                    <div class="profile-banner-warning__text">
                                        Verify your email address to finish activating your account.
                                    </div>
                                    <Show when={!!verificationMessage()}>
                                        <div class="profile-banner-warning__feedback success">
                                            {verificationMessage()}
                                        </div>
                                    </Show>
                                    <Show when={!!verificationError()}>
                                        <div class="profile-banner-warning__feedback error">
                                            {verificationError()}
                                        </div>
                                    </Show>
                                </div>
                            </div>
                            <button
                                type="button"
                                class="profile-verify-btn"
                                onClick={handleResendVerification}
                                disabled={isResendingVerification()}
                            >
                                {isResendingVerification() ? 'Sending...' : 'Resend Email'}
                            </button>
                        </div>
                    </Show>

                    {/* ── Success banner ──────────────────────────────────────────── */}
                    <Show when={success()}>
                        <div style="padding: 0.75rem 0 0;">
                            <div class="profile-banner profile-banner-success">
                                <IconCheck />
                                Profile saved successfully.
                            </div>
                        </div>
                    </Show>

                    {/* ── View mode ──────────────────────────────────────────────── */}
                    <Show
                        when={editing()}
                        fallback={
                            <div class="profile-body">

                                <div class="profile-field-row">
                                    <div class="profile-field-icon"><IconUser /></div>
                                    <div>
                                        <div class="profile-field-label">First Name</div>
                                        <div class="profile-field-value">
                                            {u()?.firstName || <span class="profile-field-empty">Not set</span>}
                                        </div>
                                    </div>
                                </div>

                                <div class="profile-field-row">
                                    <div class="profile-field-icon"><IconUser /></div>
                                    <div>
                                        <div class="profile-field-label">Last Name</div>
                                        <div class="profile-field-value">
                                            {u()?.lastName || <span class="profile-field-empty">Not set</span>}
                                        </div>
                                    </div>
                                </div>

                                <div class="profile-field-row">
                                    <div class="profile-field-icon"><IconPhone /></div>
                                    <div>
                                        <div class="profile-field-label">Phone Number</div>
                                        <div class="profile-field-value">
                                            {u()?.phoneNumber || <span class="profile-field-empty">Not set</span>}
                                        </div>
                                    </div>
                                </div>

                                <div class="profile-field-row">
                                    <div class="profile-field-icon"><IconMail /></div>
                                    <div>
                                        <div class="profile-field-label">Email</div>
                                        <div class="profile-field-value">{u()?.email}</div>
                                    </div>
                                </div>

                                <div class="profile-field-row">
                                    <div class="profile-field-icon"><IconUser /></div>
                                    <div>
                                        <div class="profile-field-label">Team Membership</div>
                                        <div class="profile-field-value">
                                            <Show
                                                when={u()?.teamId != null}
                                                fallback={'You are not currently a member of a team.'}
                                            >
                                                <Show when={!team.loading} fallback={'Loading team information...'}>
                                                    {team.error
                                                        ? 'Team information unavailable.'
                                                        : (team()?.name ?? 'Team information unavailable.')}
                                                </Show>
                                            </Show>
                                        </div>
                                    </div>
                                </div>

                                <Show when={!isProfileComplete()}>
                                    <div class="profile-field-row profile-field-row-highlight profile-field-row-incomplete">
                                        <div class="profile-remaining-fees-content">
                                            <div class="profile-field-icon"><IconUser /></div>
                                            <div>
                                                <div class="profile-field-label">Profile Completion</div>
                                                <div class="profile-field-value profile-field-value-highlight">
                                                    Your profile is incomplete.
                                                </div>
                                            </div>
                                        </div>

                                        <Button
                                            class="profile-pay-now-btn"
                                            variant="secondary"
                                            onClick={openCompleteProfileModal}
                                        >
                                            Complete Profile
                                        </Button>
                                    </div>
                                </Show>

                                <div class={`profile-field-row profile-field-row-highlight ${(u()?.feeRemainder ?? 0) <= 0 ? 'is-settled' : ''}`}>
                                    <div class="profile-remaining-fees-content">
                                        <div class="profile-field-icon"><IconMail /></div>
                                        <div>
                                            <div class="profile-field-label">Remaining Fees</div>
                                            <div class="profile-field-value profile-field-value-highlight">
                                                {(u()?.feeRemainder ?? 0) > 0
                                                    ? `${formatCents(u()?.feeRemainder ?? 0)} remaining`
                                                    : 'You have no remaining fees!'}
                                            </div>
                                        </div>
                                    </div>

                                    <Show when={(u()?.feeRemainder ?? 0) > 0}>
                                        <Button
                                            class="profile-pay-now-btn"
                                            variant="secondary"
                                            disabled={isCreatingCheckoutSession()}
                                            onClick={handlePayNow}
                                        >
                                            Pay Now
                                        </Button>
                                    </Show>
                                </div>

                                <Show when={paymentError() && !isPaymentModalOpen()}>
                                    <div class="profile-banner profile-banner-error profile-payment-error" role="alert">
                                        {paymentError()}
                                    </div>
                                </Show>

                            </div>
                        }
                    >
                        {/* ── Edit mode ──────────────────────────────────────────────── */}
                        <div class="profile-form-section">
                            <div class="profile-form-title">Edit Profile</div>

                            <form onSubmit={handleSubmit}>
                                <div class="grid grid-cols-2 gap-3 mb-4">
                                    <div>
                                        <label class={labelClass}>First Name</label>
                                        <input
                                            type="text"
                                            class={inputClass}
                                            value={firstName()}
                                            onInput={(e) => setFirstName(e.currentTarget.value)}
                                            placeholder="John"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label class={labelClass}>Last Name</label>
                                        <input
                                            type="text"
                                            class={inputClass}
                                            value={lastName()}
                                            onInput={(e) => setLastName(e.currentTarget.value)}
                                            placeholder="Doe"
                                            required
                                        />
                                    </div>
                                </div>

                                <div class="mb-1">
                                    <label class={labelClass}>Phone Number</label>
                                    <PhoneInput
                                        value={u()?.phoneNumber}
                                        onValue={(e164, valid) => {
                                            setPhoneNumber(e164);
                                            setPhoneValid(valid);
                                        }}
                                        required
                                    />
                                </div>

                                <Show when={error()}>
                                    <div style="margin-top: 0.75rem;">
                                        <div class="profile-banner profile-banner-error">
                                            <IconX />
                                            {error()}
                                        </div>
                                    </div>
                                </Show>

                                <div class="profile-actions">
                                    <button
                                        type="submit"
                                        class="profile-btn-save"
                                        disabled={!canSubmit()}
                                    >
                                        <Show when={!loading()} fallback={<span>Saving…</span>}>
                                            <IconCheck />
                                            Save Changes
                                        </Show>
                                    </button>
                                    <button
                                        type="button"
                                        class="profile-btn-cancel"
                                        onClick={cancelEdit}
                                    >
                                        <IconX />
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    </Show>

                    </div>
                </div>
            </Show>

            <Show when={isProfileReady()}>
                <CompleteProfileModal
                    isOpen={isCompleteProfileModalOpen()}
                    onClose={closeCompleteProfileModal}
                />
            </Show>

            <Modal isOpen={isPaymentModalOpen()} onClose={closePaymentModal} title="Make a Payment">
                <p class="profile-payment-modal-copy">
                    Enter the amount you would like to pay. All payments are processed by Stripe, and card transactions include a 2.9% surcharge. Fees may also be paid by cash or check if the full amount is paid by the league start date.
                </p>

                <div>
                    <div class="profile-payment-modal-label-row">
                        <label class="profile-payment-modal-label" for="payment-amount">Payment Amount</label>
                        <div class="profile-payment-modal-balance">
                            Remaining balance: {formatCents(remainingFeeCents())}
                        </div>
                    </div>
                    <div class="profile-payment-modal-input-wrap">
                        <span class="profile-payment-modal-currency">$</span>
                        <input
                            id="payment-amount"
                            type="text"
                            inputmode="decimal"
                            class="profile-payment-modal-input"
                            value={paymentAmount()}
                            onInput={(e) => {
                                setPaymentAmount(e.currentTarget.value);
                                if (paymentModalError()) setPaymentModalError('');
                            }}
                            placeholder="25.00"
                            disabled={isCreatingCheckoutSession()}
                        />
                    </div>
                </div>

                <Show when={!paymentModalError() && paymentAmountError()}>
                    <div class="profile-payment-modal-validation" role="status">
                        {paymentAmountError()}
                    </div>
                </Show>

                <Show when={paymentModalError()}>
                    <div style="margin-top: 0.9rem;">
                        <div class="profile-banner profile-banner-error" role="alert">
                            <IconX />
                            {paymentModalError()}
                        </div>
                    </div>
                </Show>

                <div class="profile-payment-modal-actions">
                    <Button
                        variant="outline"
                        onClick={closePaymentModal}
                        disabled={isCreatingCheckoutSession()}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="secondary"
                        onClick={handleProceedToStripe}
                        disabled={!canProceedToStripe()}
                    >
                        {isCreatingCheckoutSession() ? 'Opening...' : 'Proceed to Stripe'}
                    </Button>
                </div>
            </Modal>
        </>
    );
};

export default Profile;
