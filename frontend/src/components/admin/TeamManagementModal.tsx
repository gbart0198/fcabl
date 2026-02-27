import {
    createSignal,
    createResource,
    createMemo,
    For,
    Show,
    type JSX,
} from 'solid-js';
import { ApiError } from '@/api/client';
import {
    fetchTeamsWithPlayers,
    updateTeam,
    updatePlayer,
    fetchAllUsers,
} from '@/api/admin';
import type { TeamWithPlayers, AdminPlayer } from '@/types';

// ─── Icons ────────────────────────────────────────────────────────────────────

const IconX = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
);

const IconChevronLeft = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <polyline points="15 18 9 12 15 6" />
    </svg>
);

const IconChevronRight = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <polyline points="9 18 15 12 9 6" />
    </svg>
);

const IconPencil = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
);

const IconUserPlus = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="8.5" cy="7" r="4" />
        <line x1="20" y1="8" x2="20" y2="14" />
        <line x1="23" y1="11" x2="17" y2="11" />
    </svg>
);

const IconUsers = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
);

const IconSearch = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
);

const IconCheck = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5">
        <polyline points="20 6 9 17 4 12" />
    </svg>
);

const IconRefresh = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <polyline points="23 4 23 10 17 10" />
        <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
    </svg>
);

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
    onClose: () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function TeamManagementModal(props: Props): JSX.Element {
    // ── View state: 'list' | 'edit' ──────────────────────────────────────────
    const [view, setView] = createSignal<'list' | 'edit'>('list');
    const [selectedTeam, setSelectedTeam] = createSignal<TeamWithPlayers | null>(null);

    // ── Remote data ──────────────────────────────────────────────────────────
    const [teams, { refetch: refetchTeams }] = createResource(fetchTeamsWithPlayers);
    const [allPlayers, { refetch: refetchPlayers }] = createResource(fetchAllUsers);

    // ── Edit-team state ───────────────────────────────────────────────────────
    const [teamName, setTeamName] = createSignal('');
    const [nameLoading, setNameLoading] = createSignal(false);
    const [nameError, setNameError] = createSignal('');
    const [nameSuccess, setNameSuccess] = createSignal(false);

    // ── Roster state: track in-flight per player ──────────────────────────────
    const [rosterOps, setRosterOps] = createSignal<Record<number, 'removing' | 'saving'>>({});
    const [rosterErrors, setRosterErrors] = createSignal<Record<number, string>>({});

    // ── Jersey edit state ─────────────────────────────────────────────────────
    const [jerseyEdits, setJerseyEdits] = createSignal<Record<number, string>>({});

    // ── Add player state ──────────────────────────────────────────────────────
    const [playerSearch, setPlayerSearch] = createSignal('');
    const [addingPlayer, setAddingPlayer] = createSignal<number | null>(null);
    const [addError, setAddError] = createSignal('');

    // ── Local roster mirror (optimistic) ─────────────────────────────────────
    const [localRoster, setLocalRoster] = createSignal<AdminPlayer[]>([]);

    // ─────────────────────────────────────────────────────────────────────────

    const openEdit = (team: TeamWithPlayers) => {
        setSelectedTeam(team);
        setTeamName(team.name);
        setNameError('');
        setNameSuccess(false);
        setRosterOps({});
        setRosterErrors({});
        setJerseyEdits({});
        setPlayerSearch('');
        setAddError('');
        // Build local roster from teams resource (already has players embedded)
        setLocalRoster(team.players ?? []);
        setView('edit');
    };

    const backToList = () => {
        setView('list');
        setSelectedTeam(null);
    };

    // ── Derived: unassigned players matching search ───────────────────────────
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

    // ── Save team name ────────────────────────────────────────────────────────
    const handleSaveName = async () => {
        const team = selectedTeam();
        if (!team) return;
        const name = teamName().trim();
        if (!name || name === team.name) return;
        setNameLoading(true);
        setNameError('');
        setNameSuccess(false);
        try {
            const updated = await updateTeam(team.id, { name });
            setSelectedTeam({ ...team, name: updated.name });
            setNameSuccess(true);
            setTimeout(() => setNameSuccess(false), 2500);
            refetchTeams();
        } catch (err) {
            setNameError(err instanceof ApiError ? err.message : 'Failed to rename team.');
        } finally {
            setNameLoading(false);
        }
    };

    // ── Remove player from roster ─────────────────────────────────────────────
    const handleRemovePlayer = async (player: AdminPlayer) => {
        setRosterOps((prev) => ({ ...prev, [player.id]: 'removing' }));
        setRosterErrors((prev) => { const n = { ...prev }; delete n[player.id]; return n; });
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
                [player.id]: err instanceof ApiError ? err.message : 'Failed to remove player.',
            }));
        } finally {
            setRosterOps((prev) => { const n = { ...prev }; delete n[player.id]; return n; });
        }
    };

    // ── Save jersey number ────────────────────────────────────────────────────
    const handleSaveJersey = async (player: AdminPlayer) => {
        const raw = jerseyEdits()[player.id];
        if (raw === undefined) return;
        const parsed = raw === '' ? null : parseInt(raw, 10);
        if (parsed !== null && isNaN(parsed)) return;
        if (parsed === player.jerseyNumber) {
            setJerseyEdits((prev) => { const n = { ...prev }; delete n[player.id]; return n; });
            return;
        }
        setRosterOps((prev) => ({ ...prev, [player.id]: 'saving' }));
        setRosterErrors((prev) => { const n = { ...prev }; delete n[player.id]; return n; });
        try {
            await updatePlayer(player.id, {
                id: player.id,
                teamId: player.teamId ?? null,
                registrationFeeDue: player.feeRemainder ?? 0,
                jerseyNumber: parsed,
            });
            setLocalRoster((prev) =>
                prev.map((p) => (p.id === player.id ? { ...p, jerseyNumber: parsed } : p))
            );
            setJerseyEdits((prev) => { const n = { ...prev }; delete n[player.id]; return n; });
        } catch (err) {
            setRosterErrors((prev) => ({
                ...prev,
                [player.id]: err instanceof ApiError ? err.message : 'Failed to update jersey.',
            }));
        } finally {
            setRosterOps((prev) => { const n = { ...prev }; delete n[player.id]; return n; });
        }
    };

    // ── Add player to roster ──────────────────────────────────────────────────
    const handleAddPlayer = async (player: AdminPlayer) => {
        const team = selectedTeam();
        if (!team) return;
        setAddingPlayer(player.id);
        setAddError('');
        try {
            await updatePlayer(player.id, {
                id: player.id,
                teamId: team.id,
                registrationFeeDue: player.feeRemainder ?? 0,
                jerseyNumber: player.jerseyNumber ?? null,
            });
            const added: AdminPlayer = { ...player, teamId: team.id };
            setLocalRoster((prev) => [...prev, added]);
            setPlayerSearch('');
            refetchPlayers();
        } catch (err) {
            setAddError(err instanceof ApiError ? err.message : 'Failed to add player.');
        } finally {
            setAddingPlayer(null);
        }
    };

    // ─────────────────────────────────────────────────────────────────────────

    return (
        <>
            <style>{`
        .tmm-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(5, 12, 25, 0.85);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          z-index: 50;
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding: 2rem 1rem;
          overflow-y: auto;
          animation: tmmBackdropIn 0.2s ease both;
        }

        @keyframes tmmBackdropIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }

        .tmm-panel {
          width: 100%;
          max-width: 780px;
          background: linear-gradient(160deg, #0e1e35 0%, #0a1628 100%);
          border: 1px solid rgba(255, 255, 255, 0.10);
          border-radius: 20px;
          box-shadow:
            0 0 0 1px rgba(212, 185, 63, 0.07),
            0 32px 80px rgba(0, 0, 0, 0.65),
            0 12px 32px rgba(0, 0, 0, 0.4);
          overflow: hidden;
          animation: tmmPanelIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) both;
          font-family: 'DM Sans', system-ui, sans-serif;
        }

        @keyframes tmmPanelIn {
          from { opacity: 0; transform: translateY(24px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0)    scale(1); }
        }

        /* ── Modal header bar ── */
        .tmm-header {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 1.25rem 1.5rem;
          border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        }

        .tmm-header-title {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.25rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #ffffff;
          flex: 1;
        }

        .tmm-close-btn {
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

        .tmm-close-btn:hover {
          color: rgba(255, 255, 255, 0.85);
          background: rgba(255, 255, 255, 0.07);
          border-color: rgba(255, 255, 255, 0.12);
        }

        /* ── Back button ── */
        .tmm-back-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          color: rgba(255, 255, 255, 0.45);
          font-size: 0.8rem;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          background: transparent;
          border: none;
          cursor: pointer;
          padding: 0;
          transition: color 0.15s;
        }

        .tmm-back-btn:hover {
          color: rgba(255, 255, 255, 0.85);
        }

        /* ── Body ── */
        .tmm-body {
          padding: 1.5rem;
        }

        /* ── Team list ── */
        .tmm-team-list {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .tmm-team-row {
          display: flex;
          align-items: center;
          gap: 0.875rem;
          padding: 0.875rem 1rem;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.07);
          border-radius: 12px;
          transition: background 0.15s, border-color 0.15s;
          cursor: default;
        }

        .tmm-team-row:hover {
          background: rgba(255, 255, 255, 0.055);
          border-color: rgba(255, 255, 255, 0.12);
        }

        .tmm-team-avatar {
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

        .tmm-team-name {
          font-size: 0.92rem;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.88);
          flex: 1;
        }

        .tmm-team-meta {
          font-size: 0.73rem;
          color: rgba(255, 255, 255, 0.3);
          margin-top: 0.1rem;
        }

        .tmm-edit-btn {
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

        .tmm-edit-btn:hover {
          background: rgba(212, 185, 63, 0.18);
          border-color: rgba(212, 185, 63, 0.45);
          box-shadow: 0 0 10px rgba(212, 185, 63, 0.15);
        }

        /* ── Section label ── */
        .tmm-section-label {
          font-size: 0.7rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: rgba(255, 255, 255, 0.28);
          margin-bottom: 0.65rem;
          margin-top: 1.5rem;
        }

        .tmm-section-label:first-child {
          margin-top: 0;
        }

        /* ── Name field ── */
        .tmm-name-row {
          display: flex;
          gap: 0.6rem;
          align-items: stretch;
        }

        .tmm-input {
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

        .tmm-input::placeholder {
          color: rgba(255, 255, 255, 0.22);
        }

        .tmm-input:focus {
          background: rgba(255, 255, 255, 0.10);
          border-color: rgba(212, 185, 63, 0.55);
          box-shadow: 0 0 0 3px rgba(212, 185, 63, 0.10);
        }

        .tmm-save-btn {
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

        .tmm-save-btn:hover:not(:disabled) {
          box-shadow: 0 4px 14px rgba(212, 185, 63, 0.35);
          transform: translateY(-1px);
        }

        .tmm-save-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
          transform: none;
        }

        /* ── Banner ── */
        .tmm-banner {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.6rem 0.875rem;
          border-radius: 8px;
          font-size: 0.8rem;
          font-weight: 500;
          margin-top: 0.6rem;
          animation: tmm-banner-in 0.2s ease both;
        }

        @keyframes tmm-banner-in {
          from { opacity: 0; transform: translateY(-4px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        .tmm-banner-success {
          background: rgba(34, 197, 94, 0.10);
          border: 1px solid rgba(34, 197, 94, 0.25);
          color: #86efac;
        }

        .tmm-banner-error {
          background: rgba(239, 68, 68, 0.10);
          border: 1px solid rgba(239, 68, 68, 0.25);
          color: #fca5a5;
        }

        /* ── Roster table ── */
        .tmm-roster {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }

        .tmm-roster-empty {
          padding: 1.25rem;
          text-align: center;
          font-size: 0.82rem;
          color: rgba(255, 255, 255, 0.25);
          background: rgba(255, 255, 255, 0.02);
          border: 1px dashed rgba(255, 255, 255, 0.08);
          border-radius: 10px;
        }

        .tmm-player-row {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.65rem 0.875rem;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.07);
          border-radius: 10px;
          transition: background 0.15s;
        }

        .tmm-player-row:hover {
          background: rgba(255, 255, 255, 0.05);
        }

        .tmm-player-initials {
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

        .tmm-player-name {
          flex: 1;
          font-size: 0.88rem;
          font-weight: 500;
          color: rgba(255, 255, 255, 0.85);
          min-width: 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        /* ── Jersey input ── */
        .tmm-jersey-wrap {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          flex-shrink: 0;
        }

        .tmm-jersey-label {
          font-size: 0.68rem;
          font-weight: 600;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.25);
        }

        .tmm-jersey-input {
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

        .tmm-jersey-input::placeholder {
          color: rgba(255, 255, 255, 0.18);
        }

        .tmm-jersey-input:focus {
          background: rgba(255, 255, 255, 0.09);
          border-color: rgba(212, 185, 63, 0.5);
        }

        .tmm-jersey-save-btn {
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

        .tmm-jersey-save-btn:hover:not(:disabled) {
          background: rgba(212, 185, 63, 0.28);
          box-shadow: 0 0 8px rgba(212, 185, 63, 0.2);
        }

        .tmm-jersey-save-btn:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }

        /* ── Remove button ── */
        .tmm-remove-btn {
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

        .tmm-remove-btn:hover:not(:disabled) {
          background: rgba(239, 68, 68, 0.16);
          color: #fca5a5;
          border-color: rgba(239, 68, 68, 0.35);
        }

        .tmm-remove-btn:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }

        /* ── Player error ── */
        .tmm-player-error {
          font-size: 0.72rem;
          color: #fca5a5;
          padding: 0.2rem 0.5rem;
          background: rgba(239, 68, 68, 0.08);
          border-radius: 5px;
          margin-top: 0.15rem;
        }

        /* ── Add player search ── */
        .tmm-search-wrap {
          position: relative;
        }

        .tmm-search-icon {
          position: absolute;
          left: 0.75rem;
          top: 50%;
          transform: translateY(-50%);
          color: rgba(255, 255, 255, 0.28);
          pointer-events: none;
        }

        .tmm-search-input {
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

        .tmm-search-input::placeholder {
          color: rgba(255, 255, 255, 0.22);
        }

        .tmm-search-input:focus {
          background: rgba(255, 255, 255, 0.09);
          border-color: rgba(212, 185, 63, 0.45);
          box-shadow: 0 0 0 3px rgba(212, 185, 63, 0.08);
        }

        .tmm-available-list {
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
          margin-top: 0.6rem;
          max-height: 220px;
          overflow-y: auto;
          scrollbar-width: thin;
          scrollbar-color: rgba(255,255,255,0.1) transparent;
        }

        .tmm-available-list::-webkit-scrollbar { width: 4px; }
        .tmm-available-list::-webkit-scrollbar-track { background: transparent; }
        .tmm-available-list::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }

        .tmm-available-row {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.55rem 0.875rem;
          background: rgba(255, 255, 255, 0.025);
          border: 1px solid rgba(255, 255, 255, 0.06);
          border-radius: 9px;
          transition: background 0.12s, border-color 0.12s;
        }

        .tmm-available-row:hover {
          background: rgba(255, 255, 255, 0.05);
          border-color: rgba(255, 255, 255, 0.10);
        }

        .tmm-available-name {
          flex: 1;
          font-size: 0.85rem;
          color: rgba(255, 255, 255, 0.75);
        }

        .tmm-add-btn {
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

        .tmm-add-btn:hover:not(:disabled) {
          background: rgba(111, 207, 151, 0.18);
          border-color: rgba(111, 207, 151, 0.38);
        }

        .tmm-add-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .tmm-available-none {
          padding: 1rem;
          text-align: center;
          font-size: 0.8rem;
          color: rgba(255, 255, 255, 0.22);
        }

        /* ── Loading spinner ── */
        .tmm-spinner {
          width: 18px;
          height: 18px;
          border: 2px solid rgba(255,255,255,0.15);
          border-top-color: #d4b93f;
          border-radius: 50%;
          animation: tmm-spin 0.6s linear infinite;
          display: inline-block;
        }

        @keyframes tmm-spin {
          to { transform: rotate(360deg); }
        }

        .tmm-full-loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          padding: 3rem;
          color: rgba(255, 255, 255, 0.3);
          font-size: 0.82rem;
        }

        /* ── Op spinner (inline) ── */
        .tmm-op-spinner {
          width: 14px;
          height: 14px;
          border: 1.5px solid rgba(255,255,255,0.12);
          border-top-color: rgba(255,255,255,0.5);
          border-radius: 50%;
          animation: tmm-spin 0.6s linear infinite;
          flex-shrink: 0;
        }

        /* ── Divider ── */
        .tmm-divider {
          border: none;
          border-top: 1px solid rgba(255,255,255,0.06);
          margin: 1.5rem 0;
        }
      `}</style>

            {/* Backdrop — click outside to close */}
            <div
                class="tmm-backdrop"
                onClick={(e) => { if (e.target === e.currentTarget) props.onClose(); }}
            >
                <div class="tmm-panel">

                    {/* ── Modal header ─────────────────────────────────────────── */}
                    <div class="tmm-header">
                        <Show when={view() === 'edit'}>
                            <button class="tmm-back-btn" onClick={backToList}>
                                <IconChevronLeft />
                                Teams
                            </button>
                            <span style="color: rgba(255,255,255,0.2); font-size:0.8rem;">›</span>
                        </Show>
                        <span class="tmm-header-title">
                            {view() === 'list' ? 'Team Management' : selectedTeam()?.name ?? ''}
                        </span>
                        <button class="tmm-close-btn" onClick={props.onClose} aria-label="Close">
                            <IconX />
                        </button>
                    </div>

                    {/* ── Body ─────────────────────────────────────────────────── */}
                    <div class="tmm-body">

                        {/* ═══════════════════ LIST VIEW ═══════════════════════════ */}
                        <Show when={view() === 'list'}>
                            <Show
                                when={!teams.loading}
                                fallback={
                                    <div class="tmm-full-loading">
                                        <div class="tmm-spinner" />
                                        Loading teams…
                                    </div>
                                }
                            >
                                <Show
                                    when={!teams.error}
                                    fallback={
                                        <div class="tmm-banner tmm-banner-error">
                                            Failed to load teams. {String(teams.error)}
                                        </div>
                                    }
                                >
                                    <div class="tmm-team-list">
                                        <For each={teams()}>
                                            {(team) => {
                                                const initials = team.name
                                                    .split(' ')
                                                    .map((w) => w[0])
                                                    .join('')
                                                    .slice(0, 2)
                                                    .toUpperCase();
                                                const count = team.players?.length ?? 0;
                                                return (
                                                    <div class="tmm-team-row">
                                                        <div class="tmm-team-avatar">{initials}</div>
                                                        <div style="flex:1; min-width:0;">
                                                            <div class="tmm-team-name">{team.name}</div>
                                                            <div class="tmm-team-meta">
                                                                {count} player{count !== 1 ? 's' : ''}
                                                            </div>
                                                        </div>
                                                        <button
                                                            class="tmm-edit-btn"
                                                            onClick={() => openEdit(team)}
                                                        >
                                                            <IconPencil />
                                                            Edit
                                                        </button>
                                                        <IconChevronRight />
                                                    </div>
                                                );
                                            }}
                                        </For>
                                    </div>
                                </Show>
                            </Show>
                        </Show>

                        {/* ═══════════════════ EDIT VIEW ═══════════════════════════ */}
                        <Show when={view() === 'edit' && selectedTeam() !== null}>

                            {/* ── Team Name ─────────────────────────────────────────── */}
                            <div class="tmm-section-label">Team Name</div>
                            <div class="tmm-name-row">
                                <input
                                    class="tmm-input"
                                    type="text"
                                    value={teamName()}
                                    onInput={(e) => { setTeamName(e.currentTarget.value); setNameSuccess(false); setNameError(''); }}
                                    placeholder="Team name"
                                    onKeyDown={(e) => { if (e.key === 'Enter') handleSaveName(); }}
                                />
                                <button
                                    class="tmm-save-btn"
                                    onClick={handleSaveName}
                                    disabled={nameLoading() || !teamName().trim() || teamName().trim() === selectedTeam()?.name}
                                >
                                    <Show when={nameLoading()} fallback={<><IconCheck /> Save</>}>
                                        <span class="tmm-op-spinner" />
                                        Saving…
                                    </Show>
                                </button>
                            </div>
                            <Show when={nameSuccess()}>
                                <div class="tmm-banner tmm-banner-success"><IconCheck /> Team renamed successfully.</div>
                            </Show>
                            <Show when={nameError()}>
                                <div class="tmm-banner tmm-banner-error">{nameError()}</div>
                            </Show>

                            <hr class="tmm-divider" />

                            {/* ── Current Roster ────────────────────────────────────── */}
                            <div class="tmm-section-label" style="display:flex; align-items:center; justify-content:space-between;">
                                <span style="display:flex; align-items:center; gap:0.35rem;">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;flex-shrink:0;">
                                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                                        <circle cx="9" cy="7" r="4" />
                                        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                                    </svg>
                                    Roster — {localRoster().length} player{localRoster().length !== 1 ? 's' : ''}
                                </span>
                            </div>

                            <div class="tmm-roster">
                                <Show
                                    when={localRoster().length > 0}
                                    fallback={<div class="tmm-roster-empty">No players on this team yet.</div>}
                                >
                                    <For each={localRoster()}>
                                        {(player) => {
                                            const initials = `${player.firstName?.[0] ?? ''}${player.lastName?.[0] ?? ''}`.toUpperCase();
                                            const op = () => rosterOps()[player.id];
                                            const pErr = () => rosterErrors()[player.id];
                                            const jerseyVal = () =>
                                                jerseyEdits()[player.id] !== undefined
                                                    ? jerseyEdits()[player.id]
                                                    : player.jerseyNumber !== null
                                                        ? String(player.jerseyNumber)
                                                        : '';
                                            const jerseyDirty = () =>
                                                jerseyEdits()[player.id] !== undefined &&
                                                jerseyEdits()[player.id] !== (player.jerseyNumber !== null ? String(player.jerseyNumber) : '');

                                            return (
                                                <div style="display:flex; flex-direction:column; gap:0.2rem;">
                                                    <div class="tmm-player-row">
                                                        <div class="tmm-player-initials">{initials}</div>
                                                        <div class="tmm-player-name">
                                                            {player.firstName} {player.lastName}
                                                        </div>

                                                        {/* Jersey # */}
                                                        <div class="tmm-jersey-wrap">
                                                            <span class="tmm-jersey-label">#</span>
                                                            <input
                                                                class="tmm-jersey-input"
                                                                type="number"
                                                                min="0"
                                                                max="99"
                                                                placeholder="—"
                                                                value={jerseyVal()}
                                                                onInput={(e) =>
                                                                    setJerseyEdits((prev) => ({ ...prev, [player.id]: e.currentTarget.value }))
                                                                }
                                                                onKeyDown={(e) => { if (e.key === 'Enter') handleSaveJersey(player); }}
                                                                disabled={!!op()}
                                                            />
                                                            <Show when={jerseyDirty()}>
                                                                <button
                                                                    class="tmm-jersey-save-btn"
                                                                    onClick={() => handleSaveJersey(player)}
                                                                    disabled={op() === 'saving'}
                                                                    title="Save jersey number"
                                                                >
                                                                    <Show when={op() === 'saving'} fallback={<IconCheck />}>
                                                                        <span class="tmm-op-spinner" />
                                                                    </Show>
                                                                </button>
                                                            </Show>
                                                        </div>

                                                        {/* Remove */}
                                                        <button
                                                            class="tmm-remove-btn"
                                                            onClick={() => handleRemovePlayer(player)}
                                                            disabled={!!op()}
                                                            title="Remove from team"
                                                        >
                                                            <Show when={op() === 'removing'} fallback={<IconX />}>
                                                                <span class="tmm-op-spinner" />
                                                            </Show>
                                                        </button>
                                                    </div>
                                                    <Show when={pErr()}>
                                                        <div class="tmm-player-error">{pErr()}</div>
                                                    </Show>
                                                </div>
                                            );
                                        }}
                                    </For>
                                </Show>
                            </div>

                            <hr class="tmm-divider" />

                            {/* ── Add Player ────────────────────────────────────────── */}
                            <div class="tmm-section-label" style="display:flex; align-items:center; gap:0.35rem;">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;flex-shrink:0;">
                                    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                                    <circle cx="8.5" cy="7" r="4" />
                                    <line x1="20" y1="8" x2="20" y2="14" />
                                    <line x1="23" y1="11" x2="17" y2="11" />
                                </svg>
                                Add Player
                            </div>

                            <div class="tmm-search-wrap">
                                <span class="tmm-search-icon"><IconSearch /></span>
                                <input
                                    class="tmm-search-input"
                                    type="text"
                                    placeholder="Search unassigned players…"
                                    value={playerSearch()}
                                    onInput={(e) => { setPlayerSearch(e.currentTarget.value); setAddError(''); }}
                                />
                            </div>

                            <Show when={addError()}>
                                <div class="tmm-banner tmm-banner-error" style="margin-top:0.5rem;">{addError()}</div>
                            </Show>

                            <Show
                                when={!allPlayers.loading}
                                fallback={
                                    <div class="tmm-available-none">
                                        <span class="tmm-op-spinner" style="display:inline-block; margin-right:0.5rem;" />
                                        Loading players…
                                    </div>
                                }
                            >
                                <div class="tmm-available-list">
                                    <Show
                                        when={unassignedPlayers().length > 0}
                                        fallback={
                                            <div class="tmm-available-none">
                                                {playerSearch() ? 'No players match your search.' : 'No unassigned players available.'}
                                            </div>
                                        }
                                    >
                                        <For each={unassignedPlayers()}>
                                            {(player) => (
                                                <div class="tmm-available-row">
                                                    <div class="tmm-available-name">
                                                        {player.firstName} {player.lastName}
                                                    </div>
                                                    <Show when={player.jerseyNumber !== null}>
                                                        <span class="tmm-jersey-label">#{player.jerseyNumber}</span>
                                                    </Show>
                                                    <button
                                                        class="tmm-add-btn"
                                                        onClick={() => handleAddPlayer(player)}
                                                        disabled={addingPlayer() === player.id}
                                                    >
                                                        <Show when={addingPlayer() === player.id} fallback={<><IconUserPlus /> Add</>}>
                                                            <span class="tmm-op-spinner" style="border-top-color:#6fcf97;" />
                                                            Adding…
                                                        </Show>
                                                    </button>
                                                </div>
                                            )}
                                        </For>
                                    </Show>
                                </div>
                            </Show>

                        </Show>
                        {/* ═══════════════════ END EDIT VIEW ═══════════════════════ */}

                    </div>
                </div>
            </div>
        </>
    );
}
