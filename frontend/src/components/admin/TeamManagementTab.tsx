import {
    createSignal,
    createResource,
    createMemo,
    For,
    Show,
    type JSX,
} from "solid-js";
import { ApiError } from "@/api/client";
import {
    fetchTeamsWithPlayers,
    updateTeam,
    fetchAllUsers,
    updatePlayer,
} from "@/api/admin";
import {
    partialUpdateProfile
} from "@/api/profile"
import { useAuth } from "@/store/auth";
import type { TeamWithPlayers, AdminPlayer } from "@/types";
import {
    IconX,
    IconPencil,
    IconUserPlus,
    IconSearch,
    IconCheck,
    ChevronLeft,
} from "@/icons";

interface TeamEditModalProps {
    team: TeamWithPlayers;
    onClose: () => void;
    onTeamUpdated: () => void;
}

function TeamEditModal(props: TeamEditModalProps): JSX.Element {
    const auth = useAuth();
    const canAccessAdmin = createMemo(
        () => !auth.isAuthLoading() && auth.isAuthenticated() && auth.isAdmin(),
    );
    const [allPlayers, { refetch: refetchPlayers }] =
        createResource(
            () => (canAccessAdmin() ? true : undefined),
            fetchAllUsers,
        );

    const [teamName, setTeamName] = createSignal(props.team.name);
    const [nameLoading, setNameLoading] = createSignal(false);
    const [nameError, setNameError] = createSignal("");
    const [nameSuccess, setNameSuccess] = createSignal(false);

    const [rosterOps, setRosterOps] = createSignal<
        Record<number, "removing" | "saving">
    >({});
    const [rosterErrors, setRosterErrors] = createSignal<Record<number, string>>(
        {},
    );

    const [jerseyEdits, setJerseyEdits] = createSignal<Record<number, string>>(
        {},
    );

    const [playerSearch, setPlayerSearch] = createSignal("");
    const [addingPlayer, setAddingPlayer] = createSignal<number | null>(null);
    const [addError, setAddError] = createSignal("");

    const [localRoster, setLocalRoster] = createSignal<AdminPlayer[]>(
        props.team.players ?? [],
    );
    const [currentName, setCurrentName] = createSignal(props.team.name);

    const unassignedPlayers = createMemo(() => {
        const players = allPlayers();
        if (!players) return [];
        const roster = localRoster();
        const rosterIds = new Set(roster.map((p) => p.id));
        const q = playerSearch().toLowerCase().trim();
        return players
            .filter((p) => p.teamId === null && !rosterIds.has(p.id))
            .filter((p) => {
                if (!q) return true;
                return (
                    p.firstName?.toLowerCase().includes(q) ||
                    p.lastName?.toLowerCase().includes(q)
                );
            });
    });

    const handleSaveName = async () => {
        const name = teamName().trim();
        if (!name || name === currentName()) return;
        setNameLoading(true);
        setNameError("");
        setNameSuccess(false);
        updateTeam(props.team.id, { name })
            .then((_) => {
                setCurrentName(name);
                setNameSuccess(true);
                setTimeout(() => setNameSuccess(false), 2500);
                props.onTeamUpdated();
            })
            .catch((err) => {
                setNameError(
                    err instanceof ApiError ? err.message : "Failed to rename team.",
                );
            })
            .finally(() => {
                setNameLoading(false);
            });
    };

    const handleRemovePlayer = async (player: AdminPlayer) => {
        setRosterOps((prev) => ({ ...prev, [player.id]: "removing" }));
        setRosterErrors((prev) => {
            const n = { ...prev };
            delete n[player.id];
            return n;
        });
        try {
            await updatePlayer(player.id, {
                id: player.id,
                teamId: null,
                registrationFeeDue: player.feeRemainder ?? 0,
                jerseyNumber: player.jerseyNumber ?? null,
            });
            setLocalRoster((prev) => prev.filter((p) => p.id !== player.id));
            refetchPlayers();
        } catch (err) {
            setRosterErrors((prev) => ({
                ...prev,
                [player.id]:
                    err instanceof ApiError ? err.message : "Failed to remove player.",
            }));
        } finally {
            setRosterOps((prev) => {
                const n = { ...prev };
                delete n[player.id];
                return n;
            });
        }
    };

    const handleSaveJersey = async (player: AdminPlayer) => {
        const raw = jerseyEdits()[player.id];
        if (raw === undefined) return;
        const parsed = raw === "" ? null : parseInt(raw, 10);
        if (parsed !== null && isNaN(parsed)) return;
        if (parsed === player.jerseyNumber) {
            setJerseyEdits((prev) => {
                const n = { ...prev };
                delete n[player.id];
                return n;
            });
            return;
        }
        setRosterOps((prev) => ({ ...prev, [player.id]: "saving" }));
        setRosterErrors((prev) => {
            const n = { ...prev };
            delete n[player.id];
            return n;
        });
        try {
            await updatePlayer(player.id, {
                id: player.id,
                teamId: player.teamId ?? null,
                registrationFeeDue: player.feeRemainder ?? 0,
                jerseyNumber: parsed,
            });
            setLocalRoster((prev) =>
                prev.map((p) =>
                    p.id === player.id ? { ...p, jerseyNumber: parsed } : p,
                ),
            );
            setJerseyEdits((prev) => {
                const n = { ...prev };
                delete n[player.id];
                return n;
            });
        } catch (err) {
            setRosterErrors((prev) => ({
                ...prev,
                [player.id]:
                    err instanceof ApiError ? err.message : "Failed to update jersey.",
            }));
        } finally {
            setRosterOps((prev) => {
                const n = { ...prev };
                delete n[player.id];
                return n;
            });
        }
    };

    const handleAddPlayer = async (player: AdminPlayer) => {
        setAddingPlayer(player.id);
        setAddError("");
        try {
            await updatePlayer(player.id, {
                id: player.id,
                teamId: props.team.id,
                registrationFeeDue: player.feeRemainder ?? 0,
                jerseyNumber: player.jerseyNumber ?? null,
            });
            const added: AdminPlayer = { ...player, teamId: props.team.id };
            setLocalRoster((prev) => [...prev, added]);
            setPlayerSearch("");
            refetchPlayers();
        } catch (err) {
            setAddError(
                err instanceof ApiError ? err.message : "Failed to add player.",
            );
        } finally {
            setAddingPlayer(null);
        }
    };

    return (
        <>
            <style>{`
        .tem-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(5, 12, 25, 0.85);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          z-index: 60;
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding: 2rem 1rem;
          overflow-y: auto;
          animation: temBackdropIn 0.2s ease both;
        }

        @keyframes temBackdropIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }

        .tem-panel {
          width: 100%;
          max-width: 680px;
          background: linear-gradient(160deg, #0e1e35 0%, #0a1628 100%);
          border: 1px solid rgba(255, 255, 255, 0.10);
          border-radius: 20px;
          box-shadow:
            0 0 0 1px rgba(212, 185, 63, 0.07),
            0 32px 80px rgba(0, 0, 0, 0.65),
            0 12px 32px rgba(0, 0, 0, 0.4);
          overflow: hidden;
          animation: temPanelIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) both;
          font-family: 'DM Sans', system-ui, sans-serif;
        }

        @keyframes temPanelIn {
          from { opacity: 0; transform: translateY(24px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0)    scale(1); }
        }

        .tem-header {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 1.25rem 1.5rem;
          border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        }

        .tem-header-title {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.2rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #ffffff;
          flex: 1;
        }

        .tem-close-btn {
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: rgba(255, 255, 255, 0.4);
          border-radius: 8px;
          border: 1px solid transparent;
          background: transparent;
          cursor: pointer;
          transition: color 0.15s, background 0.15s, border-color 0.15s;
          flex-shrink: 0;
        }

        .tem-close-btn:hover {
          color: rgba(255, 255, 255, 0.85);
          background: rgba(255, 255, 255, 0.07);
          border-color: rgba(255, 255, 255, 0.12);
        }

        .tem-body {
          padding: 1.5rem;
        }

        .tem-section-label {
          font-size: 0.7rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: rgba(255, 255, 255, 0.28);
          margin-bottom: 0.65rem;
          margin-top: 1.5rem;
        }

        .tem-section-label:first-child { margin-top: 0; }

        .tem-name-row {
          display: flex;
          gap: 0.6rem;
          align-items: stretch;
        }

        .tem-input {
          flex: 1;
          background: rgba(255, 255, 255, 0.07);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 9px;
          color: #ffffff;
          font-size: 0.9rem;
          font-family: 'DM Sans', system-ui, sans-serif;
          padding: 0.6rem 0.875rem;
          outline: none;
          transition: border-color 0.15s, background 0.15s, box-shadow 0.15s;
        }

        .tem-input::placeholder { color: rgba(255, 255, 255, 0.22); }

        .tem-input:focus {
          background: rgba(255, 255, 255, 0.10);
          border-color: rgba(212, 185, 63, 0.55);
          box-shadow: 0 0 0 3px rgba(212, 185, 63, 0.10);
        }

        .tem-save-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding: 0.6rem 1.1rem;
          font-size: 0.8rem;
          font-weight: 700;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          color: #0d1f33;
          background: linear-gradient(135deg, #d4b93f 0%, #b4992f 100%);
          border: none;
          border-radius: 9px;
          cursor: pointer;
          transition: opacity 0.15s, box-shadow 0.15s, transform 0.15s;
          flex-shrink: 0;
          font-family: 'DM Sans', system-ui, sans-serif;
          white-space: nowrap;
        }

        .tem-save-btn:hover:not(:disabled) {
          box-shadow: 0 4px 14px rgba(212, 185, 63, 0.35);
          transform: translateY(-1px);
        }

        .tem-save-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }

        .tem-banner {
          display: flex;
          align-items: flex-start;
          gap: 0.6rem;
          padding: 0.75rem 1rem;
          border-radius: 10px;
          font-size: 0.82rem;
          font-weight: 500;
          line-height: 1.4;
          margin-top: 0.6rem;
          animation: tem-banner-in 0.2s ease both;
        }

        .tem-banner svg {
          width: 16px;
          height: 16px;
          min-width: 16px;
          flex-shrink: 0;
          margin-top: 1px;
        }

        @keyframes tem-banner-in {
          from { opacity: 0; transform: translateY(-4px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        .tem-banner-success {
          background: rgba(111, 207, 151, 0.08);
          border: 1px solid rgba(111, 207, 151, 0.22);
          color: #6fcf97;
        }

        .tem-banner-error {
          background: rgba(239, 68, 68, 0.10);
          border: 1px solid rgba(239, 68, 68, 0.25);
          color: #fca5a5;
        }

        .tem-roster {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }

        .tem-roster-empty {
          padding: 1.25rem;
          text-align: center;
          font-size: 0.82rem;
          color: rgba(255, 255, 255, 0.25);
          background: rgba(255, 255, 255, 0.02);
          border: 1px dashed rgba(255, 255, 255, 0.08);
          border-radius: 10px;
        }

        .tem-player-row {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.65rem 0.875rem;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.07);
          border-radius: 10px;
          transition: background 0.15s;
        }

        .tem-player-row:hover { background: rgba(255, 255, 255, 0.05); }

        .tem-player-initials {
          width: 32px;
          height: 32px;
          min-width: 32px;
          background: rgba(255, 255, 255, 0.07);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 0.85rem;
          font-weight: 700;
          color: rgba(255, 255, 255, 0.55);
          letter-spacing: 0.02em;
        }

        .tem-player-name {
          flex: 1;
          font-size: 0.88rem;
          font-weight: 500;
          color: rgba(255, 255, 255, 0.85);
          min-width: 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .tem-jersey-wrap {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          flex-shrink: 0;
        }

        .tem-jersey-label {
          font-size: 0.68rem;
          font-weight: 600;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.25);
        }

        .tem-jersey-input {
          width: 52px;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.10);
          border-radius: 6px;
          color: rgba(255, 255, 255, 0.75);
          font-size: 0.82rem;
          font-family: 'Barlow Condensed', sans-serif;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-align: center;
          padding: 0.3rem 0.4rem;
          outline: none;
          transition: border-color 0.15s, background 0.15s;
        }

        .tem-jersey-input::placeholder { color: rgba(255, 255, 255, 0.18); }

        .tem-jersey-input:focus {
          background: rgba(255, 255, 255, 0.09);
          border-color: rgba(212, 185, 63, 0.5);
        }

        .tem-jersey-save-btn {
          width: 26px;
          height: 26px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(212, 185, 63, 0.15);
          border: 1px solid rgba(212, 185, 63, 0.3);
          border-radius: 6px;
          color: #d4b93f;
          cursor: pointer;
          transition: background 0.15s, box-shadow 0.15s;
          flex-shrink: 0;
        }

        .tem-jersey-save-btn:hover:not(:disabled) {
          background: rgba(212, 185, 63, 0.28);
          box-shadow: 0 0 8px rgba(212, 185, 63, 0.2);
        }

        .tem-jersey-save-btn:disabled { opacity: 0.35; cursor: not-allowed; }

        .tem-remove-btn {
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(239, 68, 68, 0.08);
          border: 1px solid rgba(239, 68, 68, 0.18);
          border-radius: 7px;
          color: rgba(239, 68, 68, 0.7);
          cursor: pointer;
          transition: background 0.15s, color 0.15s, border-color 0.15s;
          flex-shrink: 0;
        }

        .tem-remove-btn:hover:not(:disabled) {
          background: rgba(239, 68, 68, 0.16);
          color: #fca5a5;
          border-color: rgba(239, 68, 68, 0.35);
        }

        .tem-remove-btn:disabled { opacity: 0.35; cursor: not-allowed; }

        .tem-player-error {
          font-size: 0.72rem;
          color: #fca5a5;
          padding: 0.2rem 0.5rem;
          background: rgba(239, 68, 68, 0.08);
          border-radius: 5px;
          margin-top: 0.15rem;
        }

        .tem-search-wrap { position: relative; }

        .tem-search-icon {
          position: absolute;
          left: 0.75rem;
          top: 50%;
          transform: translateY(-50%);
          color: rgba(255, 255, 255, 0.28);
          pointer-events: none;
        }

        .tem-search-input {
          width: 100%;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.10);
          border-radius: 9px;
          color: #ffffff;
          font-size: 0.875rem;
          font-family: 'DM Sans', system-ui, sans-serif;
          padding: 0.6rem 0.875rem 0.6rem 2.25rem;
          outline: none;
          transition: border-color 0.15s, background 0.15s, box-shadow 0.15s;
        }

        .tem-search-input::placeholder { color: rgba(255, 255, 255, 0.22); }

        .tem-search-input:focus {
          background: rgba(255, 255, 255, 0.09);
          border-color: rgba(212, 185, 63, 0.45);
          box-shadow: 0 0 0 3px rgba(212, 185, 63, 0.08);
        }

        .tem-available-list {
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
          margin-top: 0.6rem;
          max-height: 220px;
          overflow-y: auto;
          scrollbar-width: thin;
          scrollbar-color: rgba(255,255,255,0.1) transparent;
        }

        .tem-available-list::-webkit-scrollbar { width: 4px; }
        .tem-available-list::-webkit-scrollbar-track { background: transparent; }
        .tem-available-list::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }

        .tem-available-row {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.55rem 0.875rem;
          background: rgba(255, 255, 255, 0.025);
          border: 1px solid rgba(255, 255, 255, 0.06);
          border-radius: 9px;
          transition: background 0.12s, border-color 0.12s;
        }

        .tem-available-row:hover {
          background: rgba(255, 255, 255, 0.05);
          border-color: rgba(255, 255, 255, 0.10);
        }

        .tem-available-name {
          flex: 1;
          font-size: 0.85rem;
          color: rgba(255, 255, 255, 0.75);
        }

        .tem-add-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          padding: 0.3rem 0.7rem;
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          color: #6fcf97;
          background: rgba(111, 207, 151, 0.10);
          border: 1px solid rgba(111, 207, 151, 0.22);
          border-radius: 6px;
          cursor: pointer;
          transition: background 0.15s, border-color 0.15s;
          flex-shrink: 0;
          font-family: 'DM Sans', system-ui, sans-serif;
        }

        .tem-add-btn:hover:not(:disabled) {
          background: rgba(111, 207, 151, 0.18);
          border-color: rgba(111, 207, 151, 0.38);
        }

        .tem-add-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        .tem-available-none {
          padding: 1rem;
          text-align: center;
          font-size: 0.8rem;
          color: rgba(255, 255, 255, 0.22);
        }

        .tem-spinner {
          width: 18px;
          height: 18px;
          border: 2px solid rgba(255,255,255,0.15);
          border-top-color: #d4b93f;
          border-radius: 50%;
          animation: tem-spin 0.6s linear infinite;
          display: inline-block;
        }

        @keyframes tem-spin { to { transform: rotate(360deg); } }

        .tem-op-spinner {
          width: 14px;
          height: 14px;
          border: 1.5px solid rgba(255,255,255,0.12);
          border-top-color: rgba(255,255,255,0.5);
          border-radius: 50%;
          animation: tem-spin 0.6s linear infinite;
          flex-shrink: 0;
        }

        .tem-divider {
          border: none;
          border-top: 1px solid rgba(255,255,255,0.06);
          margin: 1.5rem 0;
        }
      `}</style>

            <div
                class="tem-backdrop"
                onClick={(e) => {
                    if (e.target === e.currentTarget) props.onClose();
                }}
            >
                <div class="tem-panel">
                    <div class="tem-header">
                        <button
                            class="tem-close-btn"
                            onClick={props.onClose}
                            title="Back to teams"
                            style="margin-right:0.25rem;"
                        >
                            <ChevronLeft />
                        </button>
                        <span class="tem-header-title">Edit — {currentName()}</span>
                        <button
                            class="tem-close-btn"
                            onClick={props.onClose}
                            aria-label="Close"
                        >
                            <IconX />
                        </button>
                    </div>

                    <div class="tem-body">
                        {/* Team Name */}
                        <div class="tem-section-label">Team Name</div>
                        <div class="tem-name-row">
                            <input
                                class="tem-input"
                                type="text"
                                value={teamName()}
                                onInput={(e) => {
                                    setTeamName(e.currentTarget.value);
                                    setNameSuccess(false);
                                    setNameError("");
                                }}
                                placeholder="Team name"
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") handleSaveName();
                                }}
                            />
                            <button
                                class="tem-save-btn"
                                onClick={handleSaveName}
                                disabled={
                                    nameLoading() ||
                                    !teamName().trim() ||
                                    teamName().trim() === currentName()
                                }
                            >
                                <Show
                                    when={nameLoading()}
                                    fallback={
                                        <>
                                            <IconCheck /> Save
                                        </>
                                    }
                                >
                                    <span class="tem-op-spinner" />
                                    Saving…
                                </Show>
                            </button>
                        </div>
                        <Show when={nameSuccess()}>
                            <div class="tem-banner tem-banner-success">
                                <IconCheck />
                                <span>Team renamed successfully.</span>
                            </div>
                        </Show>
                        <Show when={nameError()}>
                            <div class="tem-banner tem-banner-error">{nameError()}</div>
                        </Show>

                        <hr class="tem-divider" />

                        {/* Roster */}
                        <div
                            class="tem-section-label"
                            style="display:flex; align-items:center; gap:0.35rem;"
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="1.75"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                style="width:14px;height:14px;flex-shrink:0;"
                            >
                                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                                <circle cx="9" cy="7" r="4" />
                                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                            </svg>
                            Roster — {localRoster().length} player
                            {localRoster().length !== 1 ? "s" : ""}
                        </div>

                        <div class="tem-roster">
                            <Show
                                when={localRoster().length > 0}
                                fallback={
                                    <div class="tem-roster-empty">
                                        No players on this team yet.
                                    </div>
                                }
                            >
                                <For each={localRoster()}>
                                    {(player) => {
                                        const initials =
                                            `${player.firstName?.[0] ?? ""}${player.lastName?.[0] ?? ""}`.toUpperCase();
                                        const op = () => rosterOps()[player.id];
                                        const pErr = () => rosterErrors()[player.id];
                                        const jerseyVal = () =>
                                            jerseyEdits()[player.id] !== undefined
                                                ? jerseyEdits()[player.id]
                                                : player.jerseyNumber !== null
                                                    ? String(player.jerseyNumber)
                                                    : "";
                                        const jerseyDirty = () =>
                                            jerseyEdits()[player.id] !== undefined &&
                                            jerseyEdits()[player.id] !==
                                            (player.jerseyNumber !== null
                                                ? String(player.jerseyNumber)
                                                : "");

                                        return (
                                            <div style="display:flex; flex-direction:column; gap:0.2rem;">
                                                <div class="tem-player-row">
                                                    <div class="tem-player-initials">{initials}</div>
                                                    <div class="tem-player-name">
                                                        {player.firstName} {player.lastName}
                                                    </div>
                                                    <div class="tem-jersey-wrap">
                                                        <span class="tem-jersey-label">#</span>
                                                        <input
                                                            class="tem-jersey-input"
                                                            type="number"
                                                            min="0"
                                                            max="99"
                                                            placeholder="—"
                                                            value={jerseyVal()}
                                                            onInput={(e) =>
                                                                setJerseyEdits((prev) => ({
                                                                    ...prev,
                                                                    [player.id]: e.currentTarget.value,
                                                                }))
                                                            }
                                                            onKeyDown={(e) => {
                                                                if (e.key === "Enter") handleSaveJersey(player);
                                                            }}
                                                            disabled={!!op()}
                                                        />
                                                        <Show when={jerseyDirty()}>
                                                            <button
                                                                class="tem-jersey-save-btn"
                                                                onClick={() => handleSaveJersey(player)}
                                                                disabled={op() === "saving"}
                                                                title="Save jersey number"
                                                            >
                                                                <Show
                                                                    when={op() === "saving"}
                                                                    fallback={<IconCheck />}
                                                                >
                                                                    <span class="tem-op-spinner" />
                                                                </Show>
                                                            </button>
                                                        </Show>
                                                    </div>
                                                    <button
                                                        class="tem-remove-btn"
                                                        onClick={() => handleRemovePlayer(player)}
                                                        disabled={!!op()}
                                                        title="Remove from team"
                                                    >
                                                        <Show
                                                            when={op() === "removing"}
                                                            fallback={<IconX />}
                                                        >
                                                            <span class="tem-op-spinner" />
                                                        </Show>
                                                    </button>
                                                </div>
                                                <Show when={pErr()}>
                                                    <div class="tem-player-error">{pErr()}</div>
                                                </Show>
                                            </div>
                                        );
                                    }}
                                </For>
                            </Show>
                        </div>

                        <hr class="tem-divider" />

                        {/* Add Player */}
                        <div
                            class="tem-section-label"
                            style="display:flex; align-items:center; gap:0.35rem;"
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="1.75"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                style="width:14px;height:14px;flex-shrink:0;"
                            >
                                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                                <circle cx="8.5" cy="7" r="4" />
                                <line x1="20" y1="8" x2="20" y2="14" />
                                <line x1="23" y1="11" x2="17" y2="11" />
                            </svg>
                            Add Player
                        </div>

                        <div class="tem-search-wrap">
                            <span class="tem-search-icon">
                                <IconSearch />
                            </span>
                            <input
                                class="tem-search-input"
                                type="text"
                                placeholder="Search unassigned players…"
                                value={playerSearch()}
                                onInput={(e) => {
                                    setPlayerSearch(e.currentTarget.value);
                                    setAddError("");
                                }}
                            />
                        </div>

                        <Show when={addError()}>
                            <div
                                class="tem-banner tem-banner-error"
                                style="margin-top:0.5rem;"
                            >
                                {addError()}
                            </div>
                        </Show>

                        <Show
                            when={!allPlayers.loading}
                            fallback={
                                <div class="tem-available-none">
                                    <span
                                        class="tem-op-spinner"
                                        style="display:inline-block; margin-right:0.5rem;"
                                    />
                                    Loading players…
                                </div>
                            }
                        >
                            <div class="tem-available-list">
                                <Show
                                    when={unassignedPlayers().length > 0}
                                    fallback={
                                        <div class="tem-available-none">
                                            {playerSearch()
                                                ? "No players match your search."
                                                : "No unassigned players available."}
                                        </div>
                                    }
                                >
                                    <For each={unassignedPlayers()}>
                                        {(player) => (
                                            <div class="tem-available-row">
                                                <div class="tem-available-name">
                                                    {player.firstName} {player.lastName}
                                                </div>
                                                <Show when={player.jerseyNumber !== null}>
                                                    <span class="tem-jersey-label">
                                                        #{player.jerseyNumber}
                                                    </span>
                                                </Show>
                                                <button
                                                    class="tem-add-btn"
                                                    onClick={() =>
                                                        handleAddPlayer(player as unknown as AdminPlayer)
                                                    }
                                                    disabled={addingPlayer() === player.id}
                                                >
                                                    <Show
                                                        when={addingPlayer() === player.id}
                                                        fallback={
                                                            <>
                                                                <IconUserPlus /> Add
                                                            </>
                                                        }
                                                    >
                                                        <span
                                                            class="tem-op-spinner"
                                                            style="border-top-color:#6fcf97;"
                                                        />
                                                        Adding…
                                                    </Show>
                                                </button>
                                            </div>
                                        )}
                                    </For>
                                </Show>
                            </div>
                        </Show>
                    </div>
                </div>
            </div>
        </>
    );
}

// ─── TeamManagementTab ─────────────────────────────────────────────────────────

export default function TeamManagementTab(): JSX.Element {
    const auth = useAuth();
    const canAccessAdmin = createMemo(
        () => !auth.isAuthLoading() && auth.isAuthenticated() && auth.isAdmin(),
    );
    const [teams, { refetch: refetchTeams }] = createResource(
        () => (canAccessAdmin() ? true : undefined),
        fetchTeamsWithPlayers,
    );
    const [editingTeam, setEditingTeam] = createSignal<TeamWithPlayers | null>(
        null,
    );

    return (
        <>
            <style>{`
        .tmt-container {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .tmt-full-loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          padding: 3rem;
          color: rgba(255, 255, 255, 0.3);
          font-size: 0.82rem;
        }

        .tmt-spinner {
          width: 20px;
          height: 20px;
          border: 2px solid rgba(255,255,255,0.12);
          border-top-color: #d4b93f;
          border-radius: 50%;
          animation: tmt-spin 0.6s linear infinite;
          display: inline-block;
        }

        @keyframes tmt-spin { to { transform: rotate(360deg); } }

        .tmt-error-banner {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.75rem 1rem;
          border-radius: 10px;
          font-size: 0.82rem;
          background: rgba(239, 68, 68, 0.10);
          border: 1px solid rgba(239, 68, 68, 0.25);
          color: #fca5a5;
        }

        .tmt-team-row {
          display: flex;
          align-items: center;
          gap: 0.875rem;
          padding: 0.875rem 1rem;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.07);
          border-radius: 12px;
          transition: background 0.15s, border-color 0.15s;
        }

        .tmt-team-row:hover {
          background: rgba(255, 255, 255, 0.055);
          border-color: rgba(255, 255, 255, 0.12);
        }

        .tmt-team-avatar {
          width: 40px;
          height: 40px;
          min-width: 40px;
          background: linear-gradient(135deg, rgba(212,185,63,0.18) 0%, rgba(212,185,63,0.08) 100%);
          border: 1px solid rgba(212, 185, 63, 0.25);
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.1rem;
          font-weight: 700;
          color: #d4b93f;
          letter-spacing: 0.02em;
        }

        .tmt-team-name {
          font-size: 0.92rem;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.88);
          flex: 1;
        }

        .tmt-team-meta {
          font-size: 0.73rem;
          color: rgba(255, 255, 255, 0.3);
          margin-top: 0.1rem;
        }

        .tmt-edit-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding: 0.35rem 0.85rem;
          font-size: 0.75rem;
          font-weight: 600;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          color: #d4b93f;
          background: rgba(212, 185, 63, 0.10);
          border: 1px solid rgba(212, 185, 63, 0.25);
          border-radius: 7px;
          cursor: pointer;
          transition: background 0.15s, border-color 0.15s, box-shadow 0.15s;
          flex-shrink: 0;
        }

        .tmt-edit-btn:hover {
          background: rgba(212, 185, 63, 0.18);
          border-color: rgba(212, 185, 63, 0.45);
          box-shadow: 0 0 10px rgba(212, 185, 63, 0.15);
        }

        .tmt-empty-state {
          padding: 1rem;
          border-radius: 10px;
          border: 1px dashed rgba(255, 255, 255, 0.14);
          background: rgba(255, 255, 255, 0.02);
          color: rgba(255, 255, 255, 0.55);
          font-size: 0.85rem;
        }
      `}</style>

            <div class="tmt-container">
                <Show
                    when={!teams.loading}
                    fallback={
                        <div class="tmt-full-loading">
                            <div class="tmt-spinner" />
                            Loading teams…
                        </div>
                    }
                >
                    <Show
                        when={!teams.error}
                        fallback={
                            <div class="tmt-error-banner">
                                Failed to load teams. {String(teams.error)}
                            </div>
                        }
                    >
                        <Show
                            when={(teams()?.length ?? 0) > 0}
                            fallback={
                                <div class="tmt-empty-state">
                                    There are no teams currently registered in the admin panel
                                </div>
                            }
                        >
                            <For each={teams()}>
                                {(team) => {
                                    const initials = team.name
                                        .split(" ")
                                        .map((w) => w[0])
                                        .join("")
                                        .slice(0, 2)
                                        .toUpperCase();
                                    const count = team.players?.length ?? 0;
                                    return (
                                        <div class="tmt-team-row">
                                            <div class="tmt-team-avatar">{initials}</div>
                                            <div style="flex:1; min-width:0;">
                                                <div class="tmt-team-name">{team.name}</div>
                                                <div class="tmt-team-meta">
                                                    {count} player{count !== 1 ? "s" : ""}
                                                </div>
                                            </div>
                                            <button
                                                class="tmt-edit-btn"
                                                onClick={() => setEditingTeam(team)}
                                            >
                                                <IconPencil />
                                                Edit
                                            </button>
                                        </div>
                                    );
                                }}
                            </For>
                        </Show>
                    </Show>
                </Show>
            </div>

            <Show when={editingTeam() !== null}>
                <TeamEditModal
                    team={editingTeam()!}
                    onClose={() => setEditingTeam(null)}
                    onTeamUpdated={() => refetchTeams()}
                />
            </Show>
        </>
    );
}
