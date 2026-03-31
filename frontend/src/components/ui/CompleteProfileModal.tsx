import { createSignal, createEffect, createResource, Show, For, on } from 'solid-js';
import './CompleteProfileModal.css';
import Modal from './Modal';
import Button from './Button';
import PhoneInput from './PhoneInput';
import { useAuth } from '@/store/auth';
import { updateProfile } from '@/api/profile';
import { fetchTeams, createTeam, fetchTeamRoster } from '@/api/teams';
import { ApiError } from '@/api/client';
import type { Team, User } from '@/types';

export default function CompleteProfileModal() {
    const auth = useAuth();
    const [error, setError] = createSignal('');
    const [loading, setLoading] = createSignal(false);

    const u = () => auth.user()!;

    const [firstName, setFirstName] = createSignal(u().firstName ?? '');
    const [lastName, setLastName] = createSignal(u().lastName ?? '');
    const [phoneNumber, setPhoneNumber] = createSignal('');
    const [phoneValid, setPhoneValid] = createSignal(false);
    const [selectedTeamId, setSelectedTeamId] = createSignal<number | null>(u().teamId ?? null);
    const [jerseyNumber, setJerseyNumber] = createSignal('');

    const [isCreatingTeam, setIsCreatingTeam] = createSignal(false);
    const [newTeamName, setNewTeamName] = createSignal('');
    const [creatingTeamLoading, setCreatingTeamLoading] = createSignal(false);
    const [jerseyError, setJerseyError] = createSignal('');
    const [takenJerseys, setTakenJerseys] = createSignal<number[]>([]);
    const [rosterLoading, setRosterLoading] = createSignal(false);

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
        setError('');
        try {
            const newTeam: Team = await createTeam(name);
            // Add the new team to the local list and auto-select it
            mutateTeams((prev) => [...(prev ?? []), newTeam]);
            setSelectedTeamId(newTeam.id);
            setNewTeamName('');
            setIsCreatingTeam(false);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Failed to create team. Please try again.');
        } finally {
            setCreatingTeamLoading(false);
        }
    };

    // ─── Submit handler ────────────────────────────────────────────────────────
    const handleSubmit = async (e: Event) => {
        e.preventDefault();
        setError('');

        if (needsPhone() && !phoneValid()) {
            setError('Please enter a valid phone number.');
            return;
        }

        if (needsTeam() && selectedTeamId() == null) {
            setError('Please select or create a team.');
            return;
        }

        if (needsTeam() && !jerseyNumber().trim()) {
            setError('Please enter a jersey number.');
            return;
        }

        if (jerseyError()) {
            setError(jerseyError());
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

            await updateProfile(u().id, payload);
            auth.updateUser({ ...u(), ...payload } as User);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Failed to save profile. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Modal isOpen onClose={() => { }}>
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
                            <label class="cpm-label">First name</label>
                            <input
                                type="text"
                                class="cpm-input"
                                value={firstName()}
                                onInput={(e) => setFirstName(e.currentTarget.value)}
                                placeholder="John"
                                required
                            />
                        </div>
                    </Show>

                    <Show when={needsLastName()}>
                        <div>
                            <label class="cpm-label">Last name</label>
                            <input
                                type="text"
                                class="cpm-input"
                                value={lastName()}
                                onInput={(e) => setLastName(e.currentTarget.value)}
                                placeholder="Doe"
                                required
                            />
                        </div>
                    </Show>

                    <Show when={needsPhone()}>
                        <div class="cpm-phone-wrap">
                            <label class="cpm-label">Phone number</label>
                            <PhoneInput
                                class="cpm-input"
                                onValue={(e164, valid) => {
                                    setPhoneNumber(e164);
                                    setPhoneValid(valid);
                                }}
                                required
                            />
                        </div>
                    </Show>

                    <Show when={needsTeam()}>
                        <div>
                            <label class="cpm-label">Team</label>

                            <Show when={!isCreatingTeam()}>
                                {/* ── Team dropdown ──────────────────────────────────────── */}
                                <Show when={!teams.loading} fallback={
                                    <div style="display: flex; align-items: center; gap: 0.5rem; padding: 0.625rem 0.75rem; font-size: 0.82rem; color: rgba(255,255,255,0.35);">
                                        <svg style="width: 1rem; height: 1rem; animation: spin 1s linear infinite;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                            <circle cx="12" cy="12" r="10" stroke-dasharray="32" stroke-dashoffset="12" stroke-linecap="round" />
                                        </svg>
                                        Loading teams...
                                    </div>
                                }>
                                    <select
                                        class="cpm-input cpm-select"
                                        value={selectedTeamId() ?? ''}
                                        onChange={(e) => {
                                            const val = e.currentTarget.value;
                                            setSelectedTeamId(val ? Number(val) : null);
                                        }}
                                    >
                                        <option value="" disabled>Select a team</option>
                                        <For each={teams()}>
                                            {(team) => (
                                                <option value={team.id}>{team.name}</option>
                                            )}
                                        </For>
                                    </select>
                                </Show>

                                {/* ── Divider + create team trigger ─────────────────────── */}
                                <div style="display: flex; align-items: center; gap: 0.75rem; margin-top: 0.75rem;">
                                    <div style="flex: 1; height: 1px; background: rgba(255,255,255,0.08);"></div>
                                    <span style="font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(255,255,255,0.25); font-weight: 600;">or</span>
                                    <div style="flex: 1; height: 1px; background: rgba(255,255,255,0.08);"></div>
                                </div>
                                <button
                                    type="button"
                                    class="w-full mt-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 cursor-pointer"
                                    style="background: transparent; border: 1px dashed rgba(212,185,63,0.35); color: rgba(212,185,63,0.85);"
                                    onMouseOver={(e) => {
                                        e.currentTarget.style.borderColor = 'rgba(212,185,63,0.6)';
                                        e.currentTarget.style.background = 'rgba(212,185,63,0.06)';
                                        e.currentTarget.style.color = 'rgba(212,185,63,1)';
                                    }}
                                    onMouseOut={(e) => {
                                        e.currentTarget.style.borderColor = 'rgba(212,185,63,0.35)';
                                        e.currentTarget.style.background = 'transparent';
                                        e.currentTarget.style.color = 'rgba(212,185,63,0.85)';
                                    }}
                                    onClick={() => setIsCreatingTeam(true)}
                                >
                                    <span style="display: inline-flex; align-items: center; gap: 0.4rem;">
                                        <svg style="width: 0.85rem; height: 0.85rem;" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" viewBox="0 0 24 24">
                                            <line x1="12" y1="5" x2="12" y2="19" />
                                            <line x1="5" y1="12" x2="19" y2="12" />
                                        </svg>
                                        Create a new team
                                    </span>
                                </button>
                            </Show>

                            {/* ── Inline create team form ──────────────────────────────── */}
                            <Show when={isCreatingTeam()}>
                                <div class="cpm-create-enter">
                                    <div style="display: flex; gap: 0.5rem; align-items: stretch;">
                                        <input
                                            type="text"
                                            class="cpm-input"
                                            style="flex: 1;"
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
                                            placeholder="Enter team name"
                                            autofocus
                                        />
                                        <button
                                            type="button"
                                            class="px-3 rounded-lg transition-all duration-150 cursor-pointer"
                                            style="background: rgba(212,185,63,0.15); border: 1px solid rgba(212,185,63,0.3); color: #d4b93f; flex-shrink: 0; display: flex; align-items: center;"
                                            disabled={!newTeamName().trim() || creatingTeamLoading()}
                                            onClick={handleCreateTeam}
                                        >
                                            <Show when={!creatingTeamLoading()} fallback={
                                                <svg style="width: 1rem; height: 1rem; animation: spin 1s linear infinite;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                                    <circle cx="12" cy="12" r="10" stroke-dasharray="32" stroke-dashoffset="12" stroke-linecap="round" />
                                                </svg>
                                            }>
                                                <svg style="width: 1rem; height: 1rem;" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" viewBox="0 0 24 24">
                                                    <polyline points="20 6 9 17 4 12" />
                                                </svg>
                                            </Show>
                                        </button>
                                        <button
                                            type="button"
                                            class="px-3 rounded-lg transition-all duration-150 cursor-pointer"
                                            style="background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12); color: rgba(255,255,255,0.5); flex-shrink: 0; display: flex; align-items: center;"
                                            onClick={() => {
                                                setIsCreatingTeam(false);
                                                setNewTeamName('');
                                            }}
                                        >
                                            <svg style="width: 1rem; height: 1rem;" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" viewBox="0 0 24 24">
                                                <line x1="18" y1="6" x2="6" y2="18" />
                                                <line x1="6" y1="6" x2="18" y2="18" />
                                            </svg>
                                        </button>
                                    </div>

                                    <button
                                        type="button"
                                        class="mt-2 text-left w-full"
                                        style="font-size: 0.78rem; color: rgba(255,255,255,0.35); background: none; border: none; cursor: pointer; padding: 0;"
                                        onMouseOver={(e) => { e.currentTarget.style.color = 'rgba(255,255,255,0.55)'; }}
                                        onMouseOut={(e) => { e.currentTarget.style.color = 'rgba(255,255,255,0.35)'; }}
                                        onClick={() => {
                                            setIsCreatingTeam(false);
                                            setNewTeamName('');
                                        }}
                                    >
                                        ← Back to team list
                                    </button>
                                </div>
                            </Show>

                            {/* ── Selected team indicator ──────────────────────────────── */}
                            <Show when={selectedTeamId() != null}>
                                {(() => {
                                    const team = () => teams()?.find((t) => t.id === selectedTeamId());
                                    return (
                                        <Show when={team()}>
                                            <div style="margin-top: 0.6rem; display: flex; align-items: center; gap: 0.4rem; font-size: 0.78rem; color: rgba(212,185,63,0.8);">
                                                <svg style="width: 0.8rem; height: 0.8rem;" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" viewBox="0 0 24 24">
                                                    <polyline points="20 6 9 17 4 12" />
                                                </svg>
                                                Joining <span style="font-weight: 600; color: rgba(212,185,63,1);">{team()!.name}</span>
                                            </div>
                                        </Show>
                                    );
                                })()}
                            </Show>
                        </div>

                        {/* ── Jersey number (visible once a team is selected) ──────── */}
                        <Show when={selectedTeamId() != null}>
                            <div class="cpm-create-enter">
                                <label class="cpm-label">Jersey number</label>
                                <div style="position: relative;">
                                    <input
                                        type="number"
                                        inputmode="numeric"
                                        min="0"
                                        max="99"
                                        class={`cpm-input${jerseyError() ? ' cpm-input--error' : ''}`}
                                        value={jerseyNumber()}
                                        onInput={(e) => {
                                            const val = e.currentTarget.value;
                                            setJerseyNumber(val);
                                            validateJersey(val);
                                        }}
                                        placeholder="23"
                                    />
                                    {/* Loading indicator while roster is being fetched */}
                                    <Show when={rosterLoading()}>
                                        <div style="position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%);">
                                            <svg style="width: 0.9rem; height: 0.9rem; animation: spin 1s linear infinite; color: rgba(255,255,255,0.3);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                                <circle cx="12" cy="12" r="10" stroke-dasharray="32" stroke-dashoffset="12" stroke-linecap="round" />
                                            </svg>
                                        </div>
                                    </Show>
                                </div>

                                {/* Inline jersey validation error */}
                                <Show when={jerseyError()}>
                                    <div style="margin-top: 0.35rem; display: flex; align-items: center; gap: 0.3rem; font-size: 0.75rem; color: #fca5a5;">
                                        <svg style="width: 0.75rem; height: 0.75rem; flex-shrink: 0;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <circle cx="12" cy="12" r="10" stroke-width="2" />
                                            <line x1="12" y1="8" x2="12" y2="12" stroke-width="2" stroke-linecap="round" />
                                            <line x1="12" y1="16" x2="12.01" y2="16" stroke-width="2" stroke-linecap="round" />
                                        </svg>
                                        {jerseyError()}
                                    </div>
                                </Show>

                                {/* Valid jersey confirmation */}
                                <Show when={!jerseyError() && jerseyNumber().trim() && !rosterLoading()}>
                                    <div style="margin-top: 0.35rem; display: flex; align-items: center; gap: 0.3rem; font-size: 0.75rem; color: rgba(74,222,128,0.8);">
                                        <svg style="width: 0.75rem; height: 0.75rem; flex-shrink: 0;" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" viewBox="0 0 24 24">
                                            <polyline points="20 6 9 17 4 12" />
                                        </svg>
                                        Jersey #{jerseyNumber().trim()} is available
                                    </div>
                                </Show>
                            </div>
                        </Show>
                    </Show>

                    <Button type="submit" class="w-full" disabled={!canSubmit()}>
                        {loading() ? 'Saving...' : 'Save and continue'}
                    </Button>
                </form>
            </Modal>
        </>
    );
}
