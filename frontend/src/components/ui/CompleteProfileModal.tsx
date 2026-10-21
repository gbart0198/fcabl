import { createSignal, createEffect, createResource, Show, For, on } from 'solid-js';
import Modal from './Modal';
import Button from './Button';
import PhoneInput from './PhoneInput';
import { useAuth } from '@/store/auth';
import { partialUpdateProfile } from '@/api/profile';
import { fetchTeams, createTeam, fetchTeamRoster } from '@/api/teams';
import { ApiError } from '@/api/client';
import { enqueueToast } from '@/store/toast';
import type { Team, User } from '@/types';

interface CompleteProfileModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function CompleteProfileModal(props: CompleteProfileModalProps) {
    const auth = useAuth();
    const [loading, setLoading] = createSignal(false);

    const u = () => auth.user()!;

    const [firstName, setFirstName] = createSignal(u().firstName ?? '');
    const [lastName, setLastName] = createSignal(u().lastName ?? '');
    const [phoneNumber, setPhoneNumber] = createSignal(u().phoneNumber ?? '');
    const [phoneValid, setPhoneValid] = createSignal(false);
    const [selectedTeamId, setSelectedTeamId] = createSignal<number | null>(u().teamId ?? null);
    const [jerseyNumber, setJerseyNumber] = createSignal('');

    const [isCreatingTeam, setIsCreatingTeam] = createSignal(false);
    const [newTeamName, setNewTeamName] = createSignal('');
    const [creatingTeamLoading, setCreatingTeamLoading] = createSignal(false);
    const [jerseyError, setJerseyError] = createSignal('');
    const [takenJerseys, setTakenJerseys] = createSignal<number[]>([]);
    const [rosterLoading, setRosterLoading] = createSignal(false);

    createEffect(on(() => props.isOpen, (isOpen) => {
        if (!isOpen) return;
        setLoading(false);
        setFirstName(u().firstName ?? '');
        setLastName(u().lastName ?? '');
        setPhoneNumber(u().phoneNumber ?? '');
        setPhoneValid(false);
        setSelectedTeamId(u().teamId ?? null);
        setJerseyNumber('');
        setIsCreatingTeam(false);
        setNewTeamName('');
        setCreatingTeamLoading(false);
        setJerseyError('');
        setTakenJerseys([]);
        setRosterLoading(false);
    }));

    const [teams, { mutate: mutateTeams }] = createResource(async () => {
        const res = await fetchTeams();
        return res.data;
    });

    createEffect(on(selectedTeamId, (teamId) => {
        // Reset jersey state on team change
        setJerseyError('');
        setTakenJerseys([]);

        if (teamId == null) return;

        setRosterLoading(true);
        fetchTeamRoster(teamId)
            .then((res) => {
                const taken: number[] = [];
                for (const player of res.data) {
                    if (player.jerseyNumber != null) {
                        taken.push(player.jerseyNumber);
                    }
                }
                setTakenJerseys(taken);
                // Re-validate current input against new roster
                validateJersey(jerseyNumber());
            })
            .catch(() => {
                setTakenJerseys([]);
            })
            .finally(() => setRosterLoading(false));
    }));

    const validateJersey = (value: string) => {
        const trimmed = value.trim();
        if (!trimmed) {
            setJerseyError('');
            return;
        }
        const num = Number(trimmed);
        if (isNaN(num) || !Number.isInteger(num) || num < 0 || num > 99) {
            setJerseyError('Enter a number between 0 and 99.');
            return;
        }
        if (takenJerseys().includes(num)) {
            setJerseyError(`Jersey #${num} is already in use.`);
            return;
        }
        setJerseyError('');
    };

    // ─── Field visibility checks ───────────────────────────────────────────────
    const needsFirstName = () => !u().firstName?.trim();
    const needsLastName = () => !u().lastName?.trim();
    const needsPhone = () => !u().phoneNumber?.trim();
    const needsTeam = () => u().teamId == null;

    const canSubmit = () => {
        if (loading()) return false;
        if (needsFirstName() && !firstName().trim()) return false;
        if (needsLastName() && !lastName().trim()) return false;
        if (needsPhone() && !phoneValid()) return false;
        if (needsTeam() && selectedTeamId() == null) return false;
        if (needsTeam() && !jerseyNumber().trim()) return false;
        if (jerseyError()) return false;
        return true;
    };

    // ─── Create team handler ───────────────────────────────────────────────────
    const handleCreateTeam = async () => {
        const name = newTeamName().trim();
        if (!name) return;

        setCreatingTeamLoading(true);
        setSelectedTeamId(null); // Clear selection while creating
        try {
            const newTeam: Team = await createTeam(name);
            // Add the new team to the local list and auto-select it
            mutateTeams((prev) => [...(prev ?? []), newTeam]);
            setSelectedTeamId(newTeam.id);
            setNewTeamName('');
            setIsCreatingTeam(false);
        } catch (err) {
            enqueueToast({
                message: err instanceof ApiError ? err.message : 'Failed to create team. Please try again.',
                variant: 'error',
            });
        } finally {
            setCreatingTeamLoading(false);
        }
    };

    // ─── Submit handler ────────────────────────────────────────────────────────
    const handleSubmit = async (e: Event) => {
        e.preventDefault();

        if (needsPhone() && !phoneValid()) {
            enqueueToast({ message: 'Please enter a valid phone number.', variant: 'error' });
            return;
        }

        if (needsTeam() && selectedTeamId() == null) {
            enqueueToast({ message: 'Please select or create a team.', variant: 'error' });
            return;
        }

        if (needsTeam() && !jerseyNumber().trim()) {
            enqueueToast({ message: 'Please enter a jersey number.', variant: 'error' });
            return;
        }

        if (jerseyError()) {
            enqueueToast({ message: jerseyError(), variant: 'error' });
            return;
        }

        setLoading(true);
        try {
            const payload: Record<string, string | number> = {};
            if (needsFirstName()) payload.firstName = firstName().trim();
            if (needsLastName()) payload.lastName = lastName().trim();
            if (needsPhone()) payload.phoneNumber = phoneNumber();
            if (needsTeam()) {
                payload.teamId = selectedTeamId()!;
                payload.jerseyNumber = Number(jerseyNumber().trim());
            }

            await partialUpdateProfile(u().id, payload);
            auth.updateUser({ ...u(), ...payload } as User);
            props.onClose();
        } catch (err) {
            enqueueToast({
                message: err instanceof ApiError ? err.message : 'Failed to save profile. Please try again.',
                variant: 'error',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal isOpen={props.isOpen} onClose={props.onClose} title="Complete your profile">
            <p class="muted" style="margin: -4px 0 18px; font-size: 13.5px; line-height: 1.6;">
                Add the missing details so league staff can reach you and place you on a roster.
            </p>

            <form onSubmit={handleSubmit} class="cpm-form">
                <div class="cpm-name-grid">
                    <div>
                        <label class="label">First name</label>
                        <input
                            type="text"
                            class="input"
                            value={firstName()}
                            onInput={(e) => setFirstName(e.currentTarget.value)}
                            placeholder="First name"
                            autocomplete="given-name"
                            required
                        />
                    </div>
                    <div>
                        <label class="label">Last name</label>
                        <input
                            type="text"
                            class="input"
                            value={lastName()}
                            onInput={(e) => setLastName(e.currentTarget.value)}
                            placeholder="Last name"
                            autocomplete="family-name"
                            required
                        />
                    </div>
                </div>

                <div class="cpm-phone-wrap">
                    <label class="label">Phone number</label>
                    <PhoneInput
                        value={phoneNumber()}
                        onValue={(e164, valid) => {
                            setPhoneNumber(e164);
                            setPhoneValid(valid);
                        }}
                        required
                    />
                </div>

                <div>
                    <label class="label">Team</label>

                    <Show when={!isCreatingTeam()}>
                        <Show
                            when={!teams.loading}
                            fallback={<div class="cpm-loading">Loading teams…</div>}
                        >
                            <select
                                class="select"
                                value={selectedTeamId() ?? ''}
                                onChange={(e) => {
                                    const val = e.currentTarget.value;
                                    setSelectedTeamId(val ? Number(val) : null);
                                }}
                            >
                                <option value="" disabled>Select a team</option>
                                <For each={teams()}>
                                    {(team) => <option value={team.id}>{team.name}</option>}
                                </For>
                            </select>
                        </Show>

                        <div class="cpm-divider">
                            <span>or</span>
                        </div>

                        <button
                            type="button"
                            class="cpm-create-btn"
                            onClick={() => setIsCreatingTeam(true)}
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                                <path d="M12 5v14M5 12h14" />
                            </svg>
                            Create a new team
                        </button>
                    </Show>

                    <Show when={isCreatingTeam()}>
                        <div class="cpm-create-enter">
                            <div class="cpm-create-row">
                                <input
                                    type="text"
                                    class="input"
                                    value={newTeamName()}
                                    onInput={(e) => setNewTeamName(e.currentTarget.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleCreateTeam();
                                        }
                                        if (e.key === 'Escape') {
                                            setIsCreatingTeam(false);
                                            setNewTeamName('');
                                        }
                                    }}
                                    placeholder="Team name"
                                    autofocus
                                />
                                <button
                                    type="button"
                                    class="btn btn-primary"
                                    disabled={!newTeamName().trim() || creatingTeamLoading()}
                                    onClick={handleCreateTeam}
                                    aria-label="Create team"
                                >
                                    {creatingTeamLoading() ? 'Adding…' : 'Add'}
                                </button>
                                <button
                                    type="button"
                                    class="btn btn-secondary"
                                    onClick={() => {
                                        setIsCreatingTeam(false);
                                        setNewTeamName('');
                                    }}
                                    aria-label="Cancel creating team"
                                >
                                    Cancel
                                </button>
                            </div>
                            <button
                                type="button"
                                class="cpm-back-btn"
                                onClick={() => {
                                    setIsCreatingTeam(false);
                                    setNewTeamName('');
                                }}
                            >
                                Back to team list
                            </button>
                        </div>
                    </Show>

                    <Show when={selectedTeamId() != null}>
                        {(() => {
                            const team = () => teams()?.find((t) => t.id === selectedTeamId());
                            return (
                                <Show when={team() && !isCreatingTeam()}>
                                    <div class="cpm-selected">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                            <path d="m5 13 4 4L19 7" />
                                        </svg>
                                        Joining <strong>{team()!.name}</strong>
                                    </div>
                                </Show>
                            );
                        })()}
                    </Show>
                </div>

                <Show when={selectedTeamId() != null}>
                    <div class="cpm-create-enter">
                        <label class="label">Jersey number</label>
                        <div class="cpm-jersey-wrap">
                            <input
                                type="number"
                                inputmode="numeric"
                                min="0"
                                max="99"
                                class={`input${jerseyError() ? ' input-error' : ''}`}
                                value={jerseyNumber()}
                                onInput={(e) => {
                                    const val = e.currentTarget.value;
                                    setJerseyNumber(val);
                                    validateJersey(val);
                                }}
                                placeholder="23"
                            />
                            <Show when={rosterLoading()}>
                                <span class="cpm-spinner" aria-label="Checking jersey availability" />
                            </Show>
                        </div>

                        <Show when={jerseyError()}>
                            <div class="cpm-field-error">{jerseyError()}</div>
                        </Show>

                        <Show when={!jerseyError() && jerseyNumber().trim() && !rosterLoading()}>
                            <div class="cpm-field-ok">
                                Jersey #{jerseyNumber().trim()} is available
                            </div>
                        </Show>
                    </div>
                </Show>

                <Button type="submit" variant="primary" class="btn-block" disabled={!canSubmit()}>
                    {loading() ? 'Saving…' : 'Save and continue'}
                </Button>
            </form>

            <style>{`
                .cpm-form {
                    display: flex;
                    flex-direction: column;
                    gap: 14px;
                }

                .cpm-name-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 12px;
                }

                .cpm-loading {
                    padding: 10px 12px;
                    border: 1px solid var(--line);
                    border-radius: 10px;
                    color: var(--ink-3);
                    font-size: 13px;
                }

                .cpm-divider {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    margin: 14px 0 10px;
                    color: var(--ink-4);
                    font-size: 10.5px;
                    font-weight: 600;
                    letter-spacing: 0.07em;
                    text-transform: uppercase;
                }

                .cpm-divider::before,
                .cpm-divider::after {
                    content: '';
                    flex: 1;
                    height: 1px;
                    background: var(--line);
                }

                .cpm-create-btn {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 6px;
                    width: 100%;
                    min-height: 40px;
                    padding: 8px 12px;
                    border: 1px dashed var(--line-strong);
                    border-radius: 10px;
                    background: transparent;
                    color: var(--ink-2);
                    font-size: 13px;
                    font-weight: 500;
                    transition: border-color 150ms ease, color 150ms ease, background 150ms ease;
                }

                .cpm-create-btn:hover {
                    border-color: var(--brand);
                    background: var(--brand-soft);
                    color: var(--brand);
                }

                .cpm-create-btn svg { width: 14px; height: 14px; }

                .cpm-create-row {
                    display: flex;
                    gap: 8px;
                    align-items: stretch;
                }

                .cpm-create-row .input { flex: 1; min-width: 0; }

                .cpm-back-btn {
                    margin-top: 8px;
                    padding: 0;
                    border: 0;
                    background: transparent;
                    color: var(--ink-3);
                    font-size: 12.5px;
                    text-align: left;
                    text-decoration: underline;
                    text-underline-offset: 2px;
                }

                .cpm-back-btn:hover { color: var(--ink); }

                .cpm-selected {
                    display: flex;
                    align-items: center;
                    gap: 5px;
                    margin-top: 10px;
                    color: var(--success);
                    font-size: 12.5px;
                }

                .cpm-selected svg { width: 13px; height: 13px; }
                .cpm-selected strong { font-weight: 600; }

                .cpm-jersey-wrap {
                    position: relative;
                    display: flex;
                    align-items: center;
                }

                .cpm-jersey-wrap .input { padding-right: 38px; }

                .cpm-spinner {
                    position: absolute;
                    right: 12px;
                    width: 16px;
                    height: 16px;
                    border: 2px solid var(--line);
                    border-top-color: var(--brand);
                    border-radius: 50%;
                    animation: cpmSpin 0.8s linear infinite;
                }

                @keyframes cpmSpin { to { transform: rotate(360deg); } }

                .cpm-field-error {
                    margin-top: 5px;
                    color: var(--danger);
                    font-size: 12px;
                }

                .cpm-field-ok {
                    margin-top: 5px;
                    color: var(--success);
                    font-size: 12px;
                }

                .cpm-create-enter {
                    animation: cpmSlideIn 180ms cubic-bezier(0.16, 1, 0.3, 1) both;
                }

                @keyframes cpmSlideIn {
                    from { opacity: 0; transform: translateY(-4px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                @media (max-width: 480px) {
                    .cpm-name-grid { grid-template-columns: 1fr; }
                    .cpm-create-row { flex-wrap: wrap; }
                    .cpm-create-row .input { flex-basis: 100%; }
                }
            `}</style>
        </Modal>
    );
}
