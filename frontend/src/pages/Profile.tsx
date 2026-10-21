import { Component, createEffect, createResource, createSignal, Show } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { useAuth } from '@/store/auth';
import { dismissToastsByKey } from '@/store/toast';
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
        dismissToastsByKey('incomplete-profile');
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

    return (
        <>
            <Show when={isProfileReady()}>
                <div class="page">
                    <div class="app-container page-narrow">
                        <header class="page-header">
                            <div>
                                <div class="eyebrow">Your account</div>
                                <h1 class="display-lg">Profile</h1>
                                <p class="muted" style="margin: 8px 0 0; font-size: 15px;">
                                    Manage your contact details and league fees.
                                </p>
                            </div>
                            <Show when={!editing()}>
                                <div class="page-header-actions">
                                    <button type="button" class="btn btn-secondary" onClick={enterEdit}>
                                        <IconPencil />
                                        Edit profile
                                    </button>
                                </div>
                            </Show>
                        </header>

                        <section class="card profile-identity">
                            <div class="profile-avatar">{initials()}</div>
                            <div class="profile-identity-main">
                                <h2>{fullName()}</h2>
                                <div class="profile-identity-email">{u()?.email}</div>
                                <div class="profile-chips">
                                    <Show
                                        when={u()?.emailVerified !== false}
                                        fallback={<span class="chip chip-accent">Email unverified</span>}
                                    >
                                        <span class="chip chip-success">
                                            <span class="status-dot" />
                                            Verified
                                        </span>
                                    </Show>
                                    <Show when={u()?.teamId != null}>
                                        <span class="chip chip-neutral">
                                            {team.loading
                                                ? 'Loading team…'
                                                : team.error
                                                    ? 'Team unavailable'
                                                    : (team()?.name ?? 'Team member')}
                                        </span>
                                    </Show>
                                    <Show when={!isProfileComplete()}>
                                        <span class="chip chip-accent">Profile incomplete</span>
                                    </Show>
                                </div>
                            </div>
                        </section>

                        <Show when={u()?.emailVerified === false}>
                            <div class="alert alert-warning profile-alert">
                                <IconMail />
                                <div style="flex: 1; min-width: 0;">
                                    <strong style="display: block; margin-bottom: 2px;">Verify your email</strong>
                                    <span>
                                        Verify your email address to finish activating your account.
                                    </span>
                                    <Show when={!!verificationMessage()}>
                                        <div class="profile-feedback success">{verificationMessage()}</div>
                                    </Show>
                                    <Show when={!!verificationError()}>
                                        <div class="profile-feedback error">{verificationError()}</div>
                                    </Show>
                                </div>
                                <button
                                    type="button"
                                    class="btn btn-sm btn-secondary"
                                    onClick={handleResendVerification}
                                    disabled={isResendingVerification()}
                                >
                                    {isResendingVerification() ? 'Sending…' : 'Resend'}
                                </button>
                            </div>
                        </Show>

                        <Show when={success()}>
                            <div class="alert alert-success profile-alert" role="status">
                                <IconCheck />
                                <span>Profile saved successfully.</span>
                            </div>
                        </Show>

                        <Show
                            when={editing()}
                            fallback={
                                <div class="profile-stack">
                                    <section class="card card-pad">
                                        <h2 class="profile-section-title">Account details</h2>
                                        <dl class="profile-details">
                                            <div class="profile-detail-row">
                                                <dt>First name</dt>
                                                <dd>{u()?.firstName || <span class="profile-empty">Not set</span>}</dd>
                                            </div>
                                            <div class="profile-detail-row">
                                                <dt>Last name</dt>
                                                <dd>{u()?.lastName || <span class="profile-empty">Not set</span>}</dd>
                                            </div>
                                            <div class="profile-detail-row">
                                                <dt>Phone number</dt>
                                                <dd>{u()?.phoneNumber || <span class="profile-empty">Not set</span>}</dd>
                                            </div>
                                            <div class="profile-detail-row">
                                                <dt>Email address</dt>
                                                <dd>{u()?.email}</dd>
                                            </div>
                                            <div class="profile-detail-row">
                                                <dt>Team</dt>
                                                <dd>
                                                    <Show
                                                        when={u()?.teamId != null}
                                                        fallback={<span class="profile-empty">Not on a team</span>}
                                                    >
                                                        <Show when={!team.loading} fallback="Loading…">
                                                            {team.error
                                                                ? 'Team information unavailable.'
                                                                : (team()?.name ?? 'Team information unavailable.')}
                                                        </Show>
                                                    </Show>
                                                </dd>
                                            </div>
                                        </dl>
                                    </section>

                                    <Show when={!isProfileComplete()}>
                                        <section class="card card-pad profile-complete-card">
                                            <div>
                                                <div class="eyebrow">Action needed</div>
                                                <h2 class="profile-section-title" style="margin-top: 4px;">
                                                    Finish your profile
                                                </h2>
                                                <p class="muted" style="margin: 0; font-size: 13.5px; line-height: 1.6;">
                                                    Add the missing details so league staff can reach you and place you on a roster.
                                                </p>
                                            </div>
                                            <button type="button" class="btn btn-primary" onClick={openCompleteProfileModal}>
                                                Complete profile
                                            </button>
                                        </section>
                                    </Show>

                                    <section class={`card card-pad profile-fees${(u()?.feeRemainder ?? 0) <= 0 ? ' is-settled' : ''}`}>
                                        <div class="profile-fee-head">
                                            <div>
                                                <div class="eyebrow">League fees</div>
                                                <div class="profile-fee-amount">
                                                    {formatCents(u()?.feeRemainder ?? 0)}
                                                </div>
                                                <div class="profile-fee-label">
                                                    {(u()?.feeRemainder ?? 0) > 0 ? 'remaining balance' : 'paid in full'}
                                                </div>
                                            </div>
                                            <Show
                                                when={(u()?.feeRemainder ?? 0) > 0}
                                                fallback={<span class="chip chip-success">Settled</span>}
                                            >
                                                <button
                                                    type="button"
                                                    class="btn btn-primary"
                                                    disabled={isCreatingCheckoutSession()}
                                                    onClick={handlePayNow}
                                                >
                                                    Pay now
                                                </button>
                                            </Show>
                                        </div>
                                        <p class="profile-fee-note">
                                            Card payments are processed by Stripe and include a 2.9% surcharge.
                                            Cash or check is accepted if the full amount is paid by the league start date.
                                        </p>
                                    </section>

                                    <Show when={paymentError() && !isPaymentModalOpen()}>
                                        <div class="alert alert-error" role="alert">
                                            <IconX />
                                            <span>{paymentError()}</span>
                                        </div>
                                    </Show>
                                </div>
                            }
                        >
                            <section class="card card-pad">
                                <h2 class="profile-section-title">Edit profile</h2>
                                <form onSubmit={handleSubmit}>
                                    <div class="profile-form-grid">
                                        <div>
                                            <label class="label" for="profile-first-name">First name</label>
                                            <input
                                                id="profile-first-name"
                                                type="text"
                                                class="input"
                                                value={firstName()}
                                                onInput={(e) => setFirstName(e.currentTarget.value)}
                                                placeholder="John"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label class="label" for="profile-last-name">Last name</label>
                                            <input
                                                id="profile-last-name"
                                                type="text"
                                                class="input"
                                                value={lastName()}
                                                onInput={(e) => setLastName(e.currentTarget.value)}
                                                placeholder="Doe"
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div style="margin-top: 16px;">
                                        <label class="label">Phone number</label>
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
                                        <div class="alert alert-error" style="margin-top: 14px;" role="alert">
                                            <IconX />
                                            <span>{error()}</span>
                                        </div>
                                    </Show>

                                    <div class="profile-form-actions">
                                        <button type="submit" class="btn btn-primary" disabled={!canSubmit()}>
                                            {loading() ? 'Saving…' : 'Save changes'}
                                        </button>
                                        <button type="button" class="btn btn-ghost" onClick={cancelEdit}>
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            </section>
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

            <Modal isOpen={isPaymentModalOpen()} onClose={closePaymentModal} title="Make a payment" size="sm">
                <p class="muted" style="margin: 0 0 18px; font-size: 13.5px; line-height: 1.6;">
                    Enter the amount you would like to pay. Card payments include a 2.9% surcharge.
                    Fees may also be paid by cash or check if the full amount is paid by the league start date.
                </p>

                <div class="profile-payment-label-row">
                    <label class="label" for="payment-amount">Payment amount</label>
                    <span class="profile-payment-balance">
                        Balance: {formatCents(remainingFeeCents())}
                    </span>
                </div>

                <div class="profile-payment-input-wrap">
                    <span aria-hidden="true">$</span>
                    <input
                        id="payment-amount"
                        type="text"
                        inputmode="decimal"
                        class="input"
                        value={paymentAmount()}
                        onInput={(e) => {
                            setPaymentAmount(e.currentTarget.value);
                            if (paymentModalError()) setPaymentModalError('');
                        }}
                        placeholder="25.00"
                        disabled={isCreatingCheckoutSession()}
                    />
                </div>

                <Show when={!paymentModalError() && paymentAmountError()}>
                    <div class="hint" role="status">{paymentAmountError()}</div>
                </Show>

                <Show when={paymentModalError()}>
                    <div class="alert alert-error" style="margin-top: 14px;" role="alert">
                        <IconX />
                        <span>{paymentModalError()}</span>
                    </div>
                </Show>

                <div class="profile-payment-actions">
                    <button
                        type="button"
                        class="btn btn-secondary"
                        onClick={closePaymentModal}
                        disabled={isCreatingCheckoutSession()}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        class="btn btn-primary"
                        onClick={handleProceedToStripe}
                        disabled={!canProceedToStripe()}
                    >
                        {isCreatingCheckoutSession() ? 'Opening…' : 'Continue to Stripe'}
                    </button>
                </div>
            </Modal>

            <style>{`
                .profile-identity {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    padding: 20px;
                    margin-bottom: 14px;
                }

                .profile-avatar {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 60px;
                    height: 60px;
                    flex-shrink: 0;
                    border-radius: 999px;
                    background: var(--ink);
                    color: #fff;
                    font-family: 'Inter Tight', sans-serif;
                    font-size: 20px;
                    font-weight: 600;
                    letter-spacing: 0.01em;
                }

                .profile-identity-main { min-width: 0; }

                .profile-identity-main h2 {
                    margin: 0;
                    font-size: 20px;
                    letter-spacing: -0.02em;
                }

                .profile-identity-email {
                    margin-top: 2px;
                    color: var(--ink-3);
                    font-size: 13px;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .profile-chips {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 6px;
                    margin-top: 10px;
                }

                .profile-alert { margin-bottom: 14px; }

                .profile-feedback {
                    margin-top: 6px;
                    font-size: 12.5px;
                    font-weight: 500;
                }

                .profile-feedback.success { color: var(--success); }
                .profile-feedback.error { color: var(--danger); }

                .profile-stack {
                    display: flex;
                    flex-direction: column;
                    gap: 14px;
                }

                .profile-section-title {
                    margin: 0 0 14px;
                    font-size: 17px;
                }

                .profile-details {
                    margin: 0;
                }

                .profile-detail-row {
                    display: flex;
                    align-items: baseline;
                    justify-content: space-between;
                    gap: 20px;
                    padding: 11px 0;
                    border-bottom: 1px solid var(--line);
                }

                .profile-detail-row:last-child { border-bottom: 0; }

                .profile-detail-row dt {
                    color: var(--ink-3);
                    font-size: 13px;
                }

                .profile-detail-row dd {
                    margin: 0;
                    color: var(--ink);
                    font-size: 13.5px;
                    font-weight: 500;
                    text-align: right;
                    overflow-wrap: anywhere;
                }

                .profile-empty {
                    color: var(--ink-4);
                    font-weight: 400;
                }

                .profile-complete-card {
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                    border-color: #fedf89;
                    background: var(--accent-soft);
                }

                @media (min-width: 640px) {
                    .profile-complete-card {
                        flex-direction: row;
                        align-items: center;
                        justify-content: space-between;
                    }
                }

                .profile-fees.is-settled {
                    border-color: #abefc6;
                }

                .profile-fee-head {
                    display: flex;
                    align-items: flex-start;
                    justify-content: space-between;
                    gap: 16px;
                }

                .profile-fee-amount {
                    margin-top: 4px;
                    font-family: 'Inter Tight', sans-serif;
                    font-size: 32px;
                    font-weight: 600;
                    letter-spacing: -0.03em;
                    color: var(--ink);
                    font-variant-numeric: tabular-nums;
                }

                .profile-fee-label {
                    margin-top: 1px;
                    color: var(--ink-3);
                    font-size: 12.5px;
                }

                .profile-fee-note {
                    margin: 14px 0 0;
                    color: var(--ink-3);
                    font-size: 12px;
                    line-height: 1.6;
                }

                .profile-form-grid {
                    display: grid;
                    gap: 12px;
                }

                @media (min-width: 520px) {
                    .profile-form-grid { grid-template-columns: 1fr 1fr; }
                }

                .profile-form-actions {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-top: 20px;
                }

                .profile-payment-label-row {
                    display: flex;
                    align-items: baseline;
                    justify-content: space-between;
                    gap: 12px;
                }

                .profile-payment-balance {
                    color: var(--ink-3);
                    font-size: 12px;
                }

                .profile-payment-input-wrap {
                    position: relative;
                    display: flex;
                    align-items: center;
                }

                .profile-payment-input-wrap span {
                    position: absolute;
                    left: 13px;
                    color: var(--ink-3);
                    font-size: 14px;
                    pointer-events: none;
                }

                .profile-payment-input-wrap .input {
                    padding-left: 28px;
                }

                .profile-payment-actions {
                    display: flex;
                    justify-content: flex-end;
                    gap: 8px;
                    margin-top: 20px;
                }
            `}</style>
        </>
    );
};

export default Profile;
