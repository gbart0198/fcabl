import { createSignal, createEffect, createResource, Show, For, on } from 'solid-js';
import Modal from './Modal';
import Button from './Button';
import PhoneInput from './PhoneInput';
import { useAuth } from '@/store/auth';
import { updateProfile } from '@/api/profile';
import { fetchTeams, createTeam, fetchTeamRoster } from '@/api/teams';
import { ApiError } from '@/api/client';
import type { Team, User } from '@/types';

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

  // ─── Personal info signals ──────────────────────────────────────────────────
  const [firstName, setFirstName] = createSignal(u().firstName ?? '');
  const [lastName, setLastName] = createSignal(u().lastName ?? '');
  const [phoneNumber, setPhoneNumber] = createSignal('');
  const [phoneValid, setPhoneValid] = createSignal(false);

  // ─── Team signals ──────────────────────────────────────────────────────────
  const [selectedTeamId, setSelectedTeamId] = createSignal<number | null>(u().teamId ?? null);
  const [isCreatingTeam, setIsCreatingTeam] = createSignal(false);
  const [newTeamName, setNewTeamName] = createSignal('');
  const [creatingTeamLoading, setCreatingTeamLoading] = createSignal(false);

  // ─── Jersey number signals ─────────────────────────────────────────────────
  const [jerseyNumber, setJerseyNumber] = createSignal('');
  const [jerseyError, setJerseyError] = createSignal('');
  const [takenJerseys, setTakenJerseys] = createSignal<Map<number, string>>(new Map());
  const [rosterLoading, setRosterLoading] = createSignal(false);

  // Fetch existing teams for the dropdown
  const [teams, { mutate: mutateTeams }] = createResource(async () => {
    const res = await fetchTeams();
    return res.data;
  });

  // ─── Fetch roster when team changes (for jersey validation) ────────────────
  createEffect(on(selectedTeamId, (teamId) => {
    // Reset jersey state on team change
    setJerseyError('');
    setTakenJerseys(new Map());

    if (teamId == null) return;

    setRosterLoading(true);
    fetchTeamRoster(teamId)
      .then((res) => {
        const taken = new Map<number, string>();
        for (const player of res.data) {
          if (player.jerseyNumber != null) {
            const name = [player.firstName, player.lastName].filter(Boolean).join(' ') || 'Another player';
            taken.set(player.jerseyNumber, name);
          }
        }
        setTakenJerseys(taken);
        // Re-validate current input against new roster
        validateJersey(jerseyNumber());
      })
      .catch(() => {
        // If roster fetch fails, allow submission — don't block on a validation-only failure
        setTakenJerseys(new Map());
      })
      .finally(() => setRosterLoading(false));
  }));

  // ─── Jersey validation helper ──────────────────────────────────────────────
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
    const owner = takenJerseys().get(num);
    if (owner) {
      setJerseyError(`Jersey #${num} is taken by ${owner}.`);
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
        .cpm-select {
          appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.4)' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 0.75rem center;
          padding-right: 2.25rem;
        }
        .cpm-select option {
          background: #1a3050;
          color: #ffffff;
          padding: 0.5rem;
        }
        .cpm-create-enter {
          animation: cpmSlideIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        @keyframes cpmSlideIn {
          from { opacity: 0; transform: translateY(-6px); }
          to   { opacity: 1; transform: translateY(0); }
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

        <Show when={needsTeam()}>
          <div>
            <label style={labelStyle}>Team</label>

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
                  class={`${inputClass} cpm-select`}
                  style={inputStyle}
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
                    class={inputClass}
                    style={`${inputStyle} flex: 1;`}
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
              <label style={labelStyle}>Jersey number</label>
              <div style="position: relative;">
                <input
                  type="number"
                  inputmode="numeric"
                  min="0"
                  max="99"
                  class={inputClass}
                  style={`${inputStyle} ${jerseyError() ? 'border-color: rgba(239,68,68,0.5) !important;' : ''}`}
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
