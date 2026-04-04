import {
    createSignal,
    createResource,
    createMemo,
    createEffect,
    For,
    Show,
    type JSX,
} from 'solid-js';
import { createStore, produce } from 'solid-js/store';
import { Portal } from 'solid-js/web';
import { ApiError } from '@/api/client';
import {
    fetchAllGames,
    fetchGameById,
    updateGame,
    deleteGame,
    createGameDetail,
    updateGameDetail,
    deleteGameDetail,
    fetchTeamRoster,
} from '@/api/gameAdmin';
import { fetchTeamsWithPlayers } from '@/api/admin';
import type {
    AdminGame,
    GameStatus,
    Player,
} from '@/types';

// ─── Icons ────────────────────────────────────────────────────────────────────

const IconX = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
);

const IconSearch = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
);

const IconCalendar = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
);

const IconTrash = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <polyline points="3 6 5 6 21 6" />
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        <line x1="10" y1="11" x2="10" y2="17" />
        <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
);

const IconCheck = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5">
        <polyline points="20 6 9 17 4 12" />
    </svg>
);

const IconAlertTriangle = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
);

const IconRefresh = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <polyline points="23 4 23 10 17 10" />
        <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
    </svg>
);

// ─── Helpers ──────────────────────────────────────────────────────────────────

const toLocalDateTimeInput = (iso: string): string => {
    const d = new Date(iso);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const statusLabel = (status: GameStatus): string => {
    switch (status) {
        case 'scheduled': return 'Scheduled';
        case 'completed': return 'Completed';
        default: return status;
    }
};

const statusColor = (status: GameStatus): string => {
    switch (status) {
        case 'scheduled': return '#5b9bd5';
        case 'completed': return '#6fcf97';
        default: return '#888';
    }
};

// ─── Local Player Score Type ──────────────────────────────────────────────────

interface LocalPlayerScore {
    userId: number;
    firstName: string;
    lastName: string;
    jerseyNumber?: number;
    score: number;
    detailId?: number;
    dirty: boolean;
}

// ─── Game Detail Modal ────────────────────────────────────────────────────────

interface GameDetailModalProps {
    gameId: number;
    onClose: () => void;
    onDeleted: () => void;
}

function GameDetailModal(props: GameDetailModalProps): JSX.Element {
    const [selectedGame, setSelectedGame] = createSignal<AdminGame | null>(null);

    const [homeScore, setHomeScore] = createSignal(0);
    const [awayScore, setAwayScore] = createSignal(0);
    const [gameStatus, setGameStatus] = createSignal<GameStatus>('scheduled');
    const [gameTime, setGameTime] = createSignal('');

    const [homePlayerScores, setHomePlayerScores] = createStore<LocalPlayerScore[]>([]);
    const [awayPlayerScores, setAwayPlayerScores] = createStore<LocalPlayerScore[]>([]);

    const [detailLoading, setDetailLoading] = createSignal(true);
    const [saving, setSaving] = createSignal(false);
    const [saveError, setSaveError] = createSignal('');
    const [saveSuccess, setSaveSuccess] = createSignal(false);
    const [deleting, setDeleting] = createSignal(false);
    const [deleteConfirm, setDeleteConfirm] = createSignal(false);

    const homeStatsTotal = createMemo(() => homePlayerScores.reduce((sum, p) => sum + p.score, 0));
    const awayStatsTotal = createMemo(() => awayPlayerScores.reduce((sum, p) => sum + p.score, 0));
    const homeValid = createMemo(() => homeStatsTotal() === homeScore());
    const awayValid = createMemo(() => awayStatsTotal() === awayScore());
    const canSave = createMemo(() => homeValid() && awayValid());

    // Load game on mount
    const loadGame = async () => {
        setDetailLoading(true);
        setSaveError('');
        setSaveSuccess(false);
        setDeleteConfirm(false);
        try {
            const game = await fetchGameById(props.gameId);
            setSelectedGame(game);
            setHomeScore(game.homeScore);
            setAwayScore(game.awayScore);
            setGameStatus(game.status);
            setGameTime(toLocalDateTimeInput(game.gameTime));

            const [homeR, awayR] = await Promise.all([
                fetchTeamRoster(game.homeTeamId),
                fetchTeamRoster(game.awayTeamId),
            ]);

            const existingHomeStats = game.homeStats ?? [];
            const existingAwayStats = game.awayStats ?? [];
            const homeStatsMap = new Map(existingHomeStats.map((s) => [s.userId, s]));
            const awayStatsMap = new Map(existingAwayStats.map((s) => [s.userId, s]));

            const sortPlayers = (a: LocalPlayerScore, b: LocalPlayerScore) => {
                if (a.jerseyNumber !== undefined && b.jerseyNumber !== undefined) return a.jerseyNumber - b.jerseyNumber;
                if (a.jerseyNumber !== undefined) return -1;
                if (b.jerseyNumber !== undefined) return 1;
                return `${a.lastName}${a.firstName}`.localeCompare(`${b.lastName}${b.firstName}`);
            };

            const homePScores: LocalPlayerScore[] = homeR.map((p) => {
                const stat = homeStatsMap.get(p.userId);
                return { userId: p.userId, firstName: p.firstName, lastName: p.lastName, jerseyNumber: p.jerseyNumber, score: stat?.score ?? 0, detailId: stat?.id, dirty: false };
            });
            const awayPScores: LocalPlayerScore[] = awayR.map((p) => {
                const stat = awayStatsMap.get(p.userId);
                return { userId: p.userId, firstName: p.firstName, lastName: p.lastName, jerseyNumber: p.jerseyNumber, score: stat?.score ?? 0, detailId: stat?.id, dirty: false };
            });
            setHomePlayerScores(homePScores.sort(sortPlayers));
            setAwayPlayerScores(awayPScores.sort(sortPlayers));
        } catch (err) {
            setSaveError(err instanceof ApiError ? err.message : 'Failed to load game details');
        } finally {
            setDetailLoading(false);
        }
    };

    // Run on mount
    loadGame();

    const updatePlayerScore = (team: 'home' | 'away', userId: number, score: number) => {
        const setter = team === 'home' ? setHomePlayerScores : setAwayPlayerScores;
        setter(produce((players) => {
            const p = players.find(p => p.userId === userId);
            if (p) { p.score = score; p.dirty = true; }
        }));
    };

    const handleSave = async () => {
        const game = selectedGame();
        if (!game || !canSave()) return;
        setSaving(true);
        setSaveError('');
        setSaveSuccess(false);
        try {
            await updateGame(game.id, {
                homeTeamId: game.homeTeamId,
                awayTeamId: game.awayTeamId,
                homeScore: homeScore(),
                awayScore: awayScore(),
                status: gameStatus(),
                gameTime: new Date(gameTime()).toISOString(),
            });
            for (const p of homePlayerScores) {
                if (p.score > 0) {
                    if (p.detailId) {
                        await updateGameDetail(p.detailId, { gameId: game.id, userId: p.userId, score: p.score });
                    } else {
                        const created = await createGameDetail({ gameId: game.id, userId: p.userId, score: p.score });
                        setHomePlayerScores(ps => ps.userId === p.userId, 'detailId', created.id);
                        setHomePlayerScores(ps => ps.userId === p.userId, 'dirty', false);
                    }
                } else if (p.detailId && p.score === 0) {
                    await deleteGameDetail(p.detailId);
                    setHomePlayerScores(ps => ps.userId === p.userId, 'detailId', undefined);
                    setHomePlayerScores(ps => ps.userId === p.userId, 'dirty', false);
                }
            }
            for (const p of awayPlayerScores) {
                if (p.score > 0) {
                    if (p.detailId) {
                        await updateGameDetail(p.detailId, { gameId: game.id, userId: p.userId, score: p.score });
                    } else {
                        const created = await createGameDetail({ gameId: game.id, userId: p.userId, score: p.score });
                        setAwayPlayerScores(ps => ps.userId === p.userId, 'detailId', created.id);
                        setAwayPlayerScores(ps => ps.userId === p.userId, 'dirty', false);
                    }
                } else if (p.detailId && p.score === 0) {
                    await deleteGameDetail(p.detailId);
                    setAwayPlayerScores(ps => ps.userId === p.userId, 'detailId', undefined);
                    setAwayPlayerScores(ps => ps.userId === p.userId, 'dirty', false);
                }
            }
            setHomePlayerScores(produce((ps) => { ps.forEach(p => { p.dirty = false; }); }));
            setAwayPlayerScores(produce((ps) => { ps.forEach(p => { p.dirty = false; }); }));
            setSaveSuccess(true);
            setTimeout(() => setSaveSuccess(false), 3000);
        } catch (err) {
            setSaveError(err instanceof ApiError ? err.message : 'Failed to save game');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        const game = selectedGame();
        if (!game) return;
        setDeleting(true);
        setSaveError('');
        try {
            await deleteGame(game.id);
            props.onDeleted();
        } catch (err) {
            setSaveError(err instanceof ApiError ? err.message : 'Failed to delete game');
        } finally {
            setDeleting(false);
            setDeleteConfirm(false);
        }
    };

    return (
        <Portal>
            <style>{`
        .gdm-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.75);
          backdrop-filter: blur(4px);
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1rem;
          animation: gdmFadeIn 0.2s ease-out;
        }
        @keyframes gdmFadeIn { from { opacity: 0; } to { opacity: 1; } }

        .gdm-modal {
          background: linear-gradient(165deg, #0f2133 0%, #0a1628 100%);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 20px;
          width: 100%;
          max-width: 860px;
          max-height: 90vh;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.05) inset;
          animation: gdmSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        @keyframes gdmSlideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }

        .gdm-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 1.25rem 1.5rem;
          border-bottom: 1px solid rgba(255,255,255,0.08);
          background: rgba(0,0,0,0.2);
          flex-shrink: 0;
        }
        .gdm-title {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.25rem;
          font-weight: 700;
          color: #fff;
          letter-spacing: 0.03em;
          text-transform: uppercase;
        }
        .gdm-close-btn {
          display: flex; align-items: center; justify-content: center;
          width: 36px; height: 36px;
          border-radius: 10px; background: transparent; border: none;
          color: rgba(255,255,255,0.4); cursor: pointer;
          transition: all 0.15s ease;
        }
        .gdm-close-btn:hover { background: rgba(255,255,255,0.08); color: rgba(255,255,255,0.9); }

        .gdm-body {
          flex: 1; overflow-y: auto; padding: 1.5rem;
        }
        .gdm-body::-webkit-scrollbar { width: 4px; }
        .gdm-body::-webkit-scrollbar-track { background: transparent; }
        .gdm-body::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }

        .gdm-loading {
          display: flex; align-items: center; justify-content: center;
          padding: 4rem; color: rgba(255,255,255,0.5); gap: 0.75rem;
        }
        .gdm-spinner {
          width: 24px; height: 24px;
          border: 2px solid rgba(212,185,63,0.2); border-top-color: #d4b93f;
          border-radius: 50%; animation: gdmSpin 0.8s linear infinite;
        }
        @keyframes gdmSpin { to { transform: rotate(360deg); } }

        .gdm-error-banner {
          display: flex; align-items: center; gap: 0.5rem;
          padding: 0.75rem 1rem;
          background: rgba(235,87,87,0.1); border: 1px solid rgba(235,87,87,0.2);
          border-radius: 8px; margin-bottom: 1rem;
          color: #eb5757; font-size: 0.85rem;
        }

        .gdm-detail-header {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 1.5rem; padding-bottom: 1rem;
          border-bottom: 1px solid rgba(255,255,255,0.08);
          flex-wrap: wrap; gap: 0.75rem;
        }
        .gdm-datetime-display {
          display: flex; align-items: center; gap: 0.5rem;
          color: rgba(255,255,255,0.6); font-size: 0.9rem;
        }
        .gdm-datetime-input {
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
          border-radius: 8px; padding: 0.5rem 0.75rem; font-size: 0.85rem;
          color: #fff; outline: none; transition: border-color 0.15s ease;
        }
        .gdm-datetime-input:focus { border-color: rgba(212,185,63,0.5); }
        .gdm-status-selector { display: flex; gap: 0.5rem; }
        .gdm-status-btn {
          font-size: 0.72rem; font-weight: 600; text-transform: uppercase;
          letter-spacing: 0.05em; padding: 0.4rem 0.8rem; border-radius: 6px;
          border: 1px solid transparent; cursor: pointer; transition: all 0.15s ease;
          background: rgba(255,255,255,0.05); color: rgba(255,255,255,0.5);
        }
        .gdm-status-btn:hover { background: rgba(255,255,255,0.08); }
        .gdm-status-btn.active { border-color: currentColor; }

        .gdm-score-panel {
          display: grid; grid-template-columns: 1fr auto 1fr;
          gap: 1.5rem; align-items: center;
          margin-bottom: 2rem; padding: 1.5rem;
          background: rgba(0,0,0,0.2); border-radius: 16px;
          border: 1px solid rgba(255,255,255,0.06);
        }
        .gdm-score-team { text-align: center; }
        .gdm-score-team-name {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.1rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: 0.04em; color: rgba(255,255,255,0.7); margin-bottom: 0.75rem;
        }
        .gdm-score-input-wrapper {
          display: flex; align-items: center; justify-content: center; gap: 0.5rem;
        }
        .gdm-score-btn {
          width: 36px; height: 36px; border-radius: 8px;
          background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.1);
          color: rgba(255,255,255,0.7); font-size: 1.25rem; font-weight: 600;
          cursor: pointer; transition: all 0.15s ease;
          display: flex; align-items: center; justify-content: center;
        }
        .gdm-score-btn:hover { background: rgba(255,255,255,0.12); color: #fff; }
        .gdm-score-input {
          width: 80px; text-align: center;
          font-family: 'Barlow Condensed', sans-serif; font-size: 3rem; font-weight: 700;
          color: #fff; background: transparent; border: none;
          border-bottom: 2px solid rgba(255,255,255,0.2); outline: none;
          transition: border-color 0.15s ease;
        }
        .gdm-score-input:focus { border-color: #d4b93f; }
        .gdm-score-input::-webkit-inner-spin-button, .gdm-score-input::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
        .gdm-score-divider {
          font-family: 'Barlow Condensed', sans-serif; font-size: 2rem;
          font-weight: 300; color: rgba(255,255,255,0.2);
        }

        .gdm-stats-section { margin-bottom: 2rem; }
        .gdm-stats-title {
          font-family: 'Barlow Condensed', sans-serif; font-size: 0.85rem;
          font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em;
          color: rgba(255,255,255,0.4); margin-bottom: 1rem;
        }
        .gdm-stats-grid {
          display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;
        }
        @media (max-width: 640px) { .gdm-stats-grid { grid-template-columns: 1fr; } }
        .gdm-stats-column {
          background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.06);
          border-radius: 12px; overflow: hidden;
        }
        .gdm-stats-column-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 0.75rem 1rem;
          background: rgba(0,0,0,0.2); border-bottom: 1px solid rgba(255,255,255,0.06);
        }
        .gdm-stats-column-team {
          font-size: 0.8rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: 0.05em; color: rgba(255,255,255,0.7);
        }
        .gdm-stats-column-total { font-size: 0.75rem; font-weight: 600; padding: 0.2rem 0.5rem; border-radius: 4px; }
        .gdm-stats-column-total.valid { background: rgba(111,207,151,0.15); color: #6fcf97; }
        .gdm-stats-column-total.invalid { background: rgba(235,87,87,0.15); color: #eb5757; }
        .gdm-stats-list { max-height: 300px; overflow-y: auto; }
        .gdm-player-row {
          display: flex; align-items: center; gap: 0.75rem;
          padding: 0.6rem 1rem; border-bottom: 1px solid rgba(255,255,255,0.04);
          transition: background 0.1s ease;
        }
        .gdm-player-row:last-child { border-bottom: none; }
        .gdm-player-row:hover { background: rgba(255,255,255,0.03); }
        .gdm-player-jersey {
          width: 28px; height: 28px; border-radius: 6px;
          background: rgba(212,185,63,0.1); border: 1px solid rgba(212,185,63,0.2);
          display: flex; align-items: center; justify-content: center;
          font-size: 0.72rem; font-weight: 700; color: #d4b93f; flex-shrink: 0;
        }
        .gdm-player-jersey.no-number { background: rgba(255,255,255,0.05); border-color: rgba(255,255,255,0.1); color: rgba(255,255,255,0.3); }
        .gdm-player-name { flex: 1; font-size: 0.85rem; color: rgba(255,255,255,0.8); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .gdm-player-score-input {
          width: 50px; text-align: center; font-size: 0.9rem; font-weight: 600;
          color: #fff; background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.1); border-radius: 6px;
          padding: 0.35rem; outline: none; transition: all 0.15s ease;
        }
        .gdm-player-score-input:focus { border-color: rgba(212,185,63,0.5); background: rgba(255,255,255,0.08); }
        .gdm-player-score-input::-webkit-inner-spin-button, .gdm-player-score-input::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }

        .gdm-footer {
          display: flex; align-items: center; justify-content: space-between;
          padding: 1rem 1.5rem;
          border-top: 1px solid rgba(255,255,255,0.08); background: rgba(0,0,0,0.2);
          flex-shrink: 0; flex-wrap: wrap; gap: 0.75rem;
        }
        .gdm-footer-left { display: flex; align-items: center; gap: 0.75rem; }
        .gdm-delete-btn {
          display: flex; align-items: center; gap: 0.4rem;
          padding: 0.5rem 0.9rem; border-radius: 8px;
          background: rgba(235,87,87,0.1); border: 1px solid rgba(235,87,87,0.2);
          color: #eb5757; font-size: 0.8rem; font-weight: 600;
          cursor: pointer; transition: all 0.15s ease;
        }
        .gdm-delete-btn:hover { background: rgba(235,87,87,0.2); border-color: rgba(235,87,87,0.4); }
        .gdm-delete-confirm { display: flex; align-items: center; gap: 0.5rem; }
        .gdm-delete-confirm-text { font-size: 0.8rem; color: #eb5757; }
        .gdm-delete-confirm-btn { padding: 0.4rem 0.8rem; border-radius: 6px; font-size: 0.75rem; font-weight: 600; cursor: pointer; transition: all 0.15s ease; }
        .gdm-delete-confirm-btn.yes { background: #eb5757; border: none; color: #fff; }
        .gdm-delete-confirm-btn.no { background: transparent; border: 1px solid rgba(255,255,255,0.2); color: rgba(255,255,255,0.6); }
        .gdm-footer-right { display: flex; align-items: center; gap: 0.75rem; }
        .gdm-validation-msg { display: flex; align-items: center; gap: 0.4rem; font-size: 0.78rem; color: #eb5757; }
        .gdm-save-btn {
          display: flex; align-items: center; gap: 0.4rem;
          padding: 0.6rem 1.25rem; border-radius: 8px;
          background: #d4b93f; border: none; color: #000;
          font-size: 0.85rem; font-weight: 700; cursor: pointer; transition: all 0.15s ease;
        }
        .gdm-save-btn:hover:not(:disabled) { background: #e5ca50; }
        .gdm-save-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .gdm-save-btn.success { background: #6fcf97; }
      `}</style>

            <div class="gdm-overlay" onClick={(e) => e.target === e.currentTarget && props.onClose()}>
                <div class="gdm-modal">
                    <div class="gdm-header">
                        <span class="gdm-title">Edit Game</span>
                        <button class="gdm-close-btn" onClick={props.onClose}><IconX /></button>
                    </div>

                    <div class="gdm-body">
                        <Show when={!detailLoading()} fallback={<div class="gdm-loading"><div class="gdm-spinner" />Loading game details...</div>}>
                            <Show when={selectedGame()}>
                                {(game) => (
                                    <>
                                        <Show when={saveError()}>
                                            <div class="gdm-error-banner"><IconAlertTriangle />{saveError()}</div>
                                        </Show>

                                        <div class="gdm-detail-header">
                                            <div class="gdm-datetime-display">
                                                <IconCalendar />
                                                <input
                                                    type="datetime-local"
                                                    class="gdm-datetime-input"
                                                    value={gameTime()}
                                                    onInput={(e) => setGameTime(e.currentTarget.value)}
                                                />
                                            </div>
                                            <div class="gdm-status-selector">
                                                <button
                                                    class={`gdm-status-btn ${gameStatus() === 'scheduled' ? 'active' : ''}`}
                                                    style={gameStatus() === 'scheduled' ? `color: ${statusColor('scheduled')};` : ''}
                                                    onClick={() => setGameStatus('scheduled')}
                                                >Scheduled</button>
                                                <button
                                                    class={`gdm-status-btn ${gameStatus() === 'completed' ? 'active' : ''}`}
                                                    style={gameStatus() === 'completed' ? `color: ${statusColor('completed')};` : ''}
                                                    onClick={() => setGameStatus('completed')}
                                                >Completed</button>
                                            </div>
                                        </div>

                                        <div class="gdm-score-panel">
                                            <div class="gdm-score-team">
                                                <div class="gdm-score-team-name">{game().homeTeamName ?? 'Home'}</div>
                                                <div class="gdm-score-input-wrapper">
                                                    <input type="number" class="gdm-score-input" min="0" value={homeScore()} onInput={(e) => setHomeScore(Math.max(0, parseInt(e.currentTarget.value) || 0))} />
                                                </div>
                                            </div>
                                            <div class="gdm-score-divider">:</div>
                                            <div class="gdm-score-team">
                                                <div class="gdm-score-team-name">{game().awayTeamName ?? 'Away'}</div>
                                                <div class="gdm-score-input-wrapper">
                                                    <input type="number" class="gdm-score-input" min="0" value={awayScore()} onInput={(e) => setAwayScore(Math.max(0, parseInt(e.currentTarget.value) || 0))} />
                                                </div>
                                            </div>
                                        </div>

                                        <div class="gdm-stats-section">
                                            <div class="gdm-stats-title">Player Stats</div>
                                            <div class="gdm-stats-grid">
                                                <div class="gdm-stats-column">
                                                    <div class="gdm-stats-column-header">
                                                        <span class="gdm-stats-column-team">{game().homeTeamName ?? 'Home'}</span>
                                                        <span class={`gdm-stats-column-total ${homeValid() ? 'valid' : 'invalid'}`}>{homeStatsTotal()} / {homeScore()}</span>
                                                    </div>
                                                    <div class="gdm-stats-list">
                                                        <For each={homePlayerScores}>
                                                            {(player) => (
                                                                <div class="gdm-player-row">
                                                                    <div class={`gdm-player-jersey ${player.jerseyNumber === undefined ? 'no-number' : ''}`}>{player.jerseyNumber ?? '—'}</div>
                                                                    <span class="gdm-player-name">{player.firstName} {player.lastName}</span>
                                                                    <input type="number" class="gdm-player-score-input" min="0" ref={(el) => { el.value = String(player.score); }} onInput={(e) => updatePlayerScore('home', player.userId, Math.max(0, parseInt(e.currentTarget.value) || 0))} />
                                                                </div>
                                                            )}
                                                        </For>
                                                        <Show when={homePlayerScores.length === 0}>
                                                            <div class="gdm-player-row" style="justify-content:center;color:rgba(255,255,255,0.4);">No players on roster</div>
                                                        </Show>
                                                    </div>
                                                </div>
                                                <div class="gdm-stats-column">
                                                    <div class="gdm-stats-column-header">
                                                        <span class="gdm-stats-column-team">{game().awayTeamName ?? 'Away'}</span>
                                                        <span class={`gdm-stats-column-total ${awayValid() ? 'valid' : 'invalid'}`}>{awayStatsTotal()} / {awayScore()}</span>
                                                    </div>
                                                    <div class="gdm-stats-list">
                                                        <For each={awayPlayerScores}>
                                                            {(player) => (
                                                                <div class="gdm-player-row">
                                                                    <div class={`gdm-player-jersey ${player.jerseyNumber === undefined ? 'no-number' : ''}`}>{player.jerseyNumber ?? '—'}</div>
                                                                    <span class="gdm-player-name">{player.firstName} {player.lastName}</span>
                                                                    <input type="number" class="gdm-player-score-input" min="0" ref={(el) => { el.value = String(player.score); }} onInput={(e) => updatePlayerScore('away', player.userId, Math.max(0, parseInt(e.currentTarget.value) || 0))} />
                                                                </div>
                                                            )}
                                                        </For>
                                                        <Show when={awayPlayerScores.length === 0}>
                                                            <div class="gdm-player-row" style="justify-content:center;color:rgba(255,255,255,0.4);">No players on roster</div>
                                                        </Show>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </Show>
                        </Show>
                    </div>

                    <Show when={!detailLoading() && selectedGame()}>
                        <div class="gdm-footer">
                            <div class="gdm-footer-left">
                                <Show
                                    when={!deleteConfirm()}
                                    fallback={
                                        <div class="gdm-delete-confirm">
                                            <span class="gdm-delete-confirm-text">Delete this game?</span>
                                            <button class="gdm-delete-confirm-btn yes" onClick={handleDelete} disabled={deleting()}>{deleting() ? 'Deleting...' : 'Yes, Delete'}</button>
                                            <button class="gdm-delete-confirm-btn no" onClick={() => setDeleteConfirm(false)}>Cancel</button>
                                        </div>
                                    }
                                >
                                    <button class="gdm-delete-btn" onClick={() => setDeleteConfirm(true)}><IconTrash />Delete Game</button>
                                </Show>
                            </div>
                            <div class="gdm-footer-right">
                                <Show when={!canSave()}>
                                    <div class="gdm-validation-msg"><IconAlertTriangle />Player stats must match team scores</div>
                                </Show>
                                <button
                                    class={`gdm-save-btn ${saveSuccess() ? 'success' : ''}`}
                                    onClick={handleSave}
                                    disabled={!canSave() || saving()}
                                >
                                    <Show when={saveSuccess()} fallback={saving() ? 'Saving...' : 'Save Changes'}>
                                        <IconCheck />Saved!
                                    </Show>
                                </button>
                            </div>
                        </div>
                    </Show>
                </div>
            </div>
        </Portal>
    );
}

// ─── Game Management Tab ──────────────────────────────────────────────────────

const PAGE_SIZE = 10;

export default function GameManagementTab(): JSX.Element {
    const [statusFilter, setStatusFilter] = createSignal<GameStatus | 'all'>('all');
    const [teamFilter, setTeamFilter] = createSignal<number | 'all'>('all');
    const [searchQuery, setSearchQuery] = createSignal('');
    const [selectedGameId, setSelectedGameId] = createSignal<number | null>(null);
    const [currentPage, setCurrentPage] = createSignal(1);

    const [games, { refetch: refetchGames }] = createResource(fetchAllGames);
    const [teams] = createResource(fetchTeamsWithPlayers);

    const filteredGames = createMemo(() => {
        const all = games();
        if (!all) return [];
        let result = [...all];
        const sf = statusFilter();
        if (sf !== 'all') result = result.filter((g) => g.status === sf);
        const tf = teamFilter();
        if (tf !== 'all') result = result.filter((g) => g.homeTeamId === tf || g.awayTeamId === tf);
        const q = searchQuery().toLowerCase().trim();
        if (q) result = result.filter((g) => {
            const home = g.homeTeamName?.toLowerCase() ?? '';
            const away = g.awayTeamName?.toLowerCase() ?? '';
            return home.includes(q) || away.includes(q);
        });
        result.sort((a, b) => new Date(b.gameTime).getTime() - new Date(a.gameTime).getTime());
        return result;
    });

    const totalPages = createMemo(() => Math.max(1, Math.ceil(filteredGames().length / PAGE_SIZE)));
    const paginatedGames = createMemo(() => {
        const start = (currentPage() - 1) * PAGE_SIZE;
        return filteredGames().slice(start, start + PAGE_SIZE);
    });

    // Reset to page 1 whenever filters change
    createEffect(() => {
        statusFilter(); teamFilter(); searchQuery();
        setCurrentPage(1);
    });

    const PaginationBar = (): JSX.Element => (
        <Show when={totalPages() > 1}>
            <div class="gmt-pagination">
                <button
                    class="gmt-page-btn"
                    disabled={currentPage() === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><polyline points="15 18 9 12 15 6"/></svg>
                </button>
                <span class="gmt-page-info">Page {currentPage()} of {totalPages()}</span>
                <button
                    class="gmt-page-btn"
                    disabled={currentPage() === totalPages()}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages(), p + 1))}
                    aria-label="Next page"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><polyline points="9 18 15 12 9 6"/></svg>
                </button>
            </div>
        </Show>
    );

    return (
        <>
            <style>{`
        .gmt-filters {
          display: flex; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1.25rem;
        }
        .gmt-filter-group { display: flex; flex-direction: column; gap: 0.35rem; }
        .gmt-filter-label {
          font-size: 0.7rem; font-weight: 600; text-transform: uppercase;
          letter-spacing: 0.08em; color: rgba(255,255,255,0.4);
        }
        .gmt-select, .gmt-search {
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
          border-radius: 8px; padding: 0.5rem 0.75rem; font-size: 0.85rem;
          color: #fff; outline: none; transition: border-color 0.15s ease; min-width: 140px;
        }
        .gmt-select:focus, .gmt-search:focus { border-color: rgba(212,185,63,0.5); }
        .gmt-select option { background: #0f2133; }
        .gmt-search { min-width: 200px; }
        .gmt-search-wrapper { position: relative; }
        .gmt-search-icon {
          position: absolute; right: 0.75rem; top: 50%;
          transform: translateY(-50%); color: rgba(255,255,255,0.3); pointer-events: none;
        }
        .gmt-refresh-btn {
          display: flex; align-items: center; gap: 0.4rem;
          padding: 0.4rem 0.7rem; border-radius: 6px;
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
          color: rgba(255,255,255,0.6); font-size: 0.75rem; font-weight: 600;
          cursor: pointer; transition: all 0.15s ease;
        }
        .gmt-refresh-btn:hover { background: rgba(255,255,255,0.08); color: rgba(255,255,255,0.9); }

        .gmt-games-list { display: flex; flex-direction: column; gap: 0.5rem; }
        .gmt-game-card {
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.09);
          border-radius: 12px; padding: 1rem 1.25rem;
          display: flex; align-items: center; gap: 1rem;
          cursor: pointer; transition: all 0.15s ease;
        }
        .gmt-game-card:hover {
          background: rgba(255,255,255,0.06); border-color: rgba(255,255,255,0.12);
          transform: translateX(2px);
        }
        .gmt-game-date { min-width: 90px; text-align: center; }
        .gmt-game-date-day { font-size: 0.7rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: rgba(255,255,255,0.4); }
        .gmt-game-date-num { font-family: 'Barlow Condensed', sans-serif; font-size: 1.5rem; font-weight: 700; color: #fff; line-height: 1.1; }
        .gmt-game-date-month { font-size: 0.75rem; color: rgba(255,255,255,0.5); }
        .gmt-game-matchup { flex: 1; display: flex; align-items: center; gap: 0.75rem; }
        .gmt-team { flex: 1; text-align: center; }
        .gmt-team-name { font-size: 0.9rem; font-weight: 600; color: rgba(255,255,255,0.85); }
        .gmt-team-score { font-family: 'Barlow Condensed', sans-serif; font-size: 1.75rem; font-weight: 700; color: #fff; line-height: 1; }
        .gmt-team-score.winner { color: #6fcf97; }
        .gmt-vs { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: rgba(255,255,255,0.25); }
        .gmt-game-status {
          font-size: 0.68rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: 0.06em; padding: 0.25rem 0.6rem; border-radius: 4px; white-space: nowrap;
        }
        .gmt-empty { text-align: center; padding: 3rem 1rem; color: rgba(255,255,255,0.4); }
        .gmt-loading { display: flex; align-items: center; justify-content: center; padding: 3rem; color: rgba(255,255,255,0.5); gap: 0.75rem; }
        .gmt-spinner {
          width: 24px; height: 24px;
          border: 2px solid rgba(212,185,63,0.2); border-top-color: #d4b93f;
          border-radius: 50%; animation: gmtSpin 0.8s linear infinite;
        }
        @keyframes gmtSpin { to { transform: rotate(360deg); } }

        @media (max-width: 640px) {
          .gmt-game-card { flex-wrap: wrap; gap: 0.5rem; }
          .gmt-game-date { min-width: 70px; }
          .gmt-game-matchup { min-width: 0; }
          .gmt-game-status { width: 100%; text-align: center; }
        }

        .gmt-pagination {
          display: flex; align-items: center; justify-content: center;
          gap: 0.75rem; padding: 0.5rem 0;
        }
        .gmt-page-btn {
          display: flex; align-items: center; justify-content: center;
          width: 32px; height: 32px; border-radius: 8px;
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
          color: rgba(255,255,255,0.7); cursor: pointer; transition: all 0.15s ease;
          flex-shrink: 0;
        }
        .gmt-page-btn:hover:not(:disabled) { background: rgba(212,185,63,0.12); border-color: rgba(212,185,63,0.35); color: #d4b93f; }
        .gmt-page-btn:disabled { opacity: 0.3; cursor: not-allowed; }
        .gmt-page-info {
          font-size: 0.8rem; font-weight: 600; color: rgba(255,255,255,0.45);
          letter-spacing: 0.03em; min-width: 100px; text-align: center;
        }
      `}</style>

            <div class="gmt-filters">
                <div class="gmt-filter-group">
                    <span class="gmt-filter-label">Status</span>
                    <select class="gmt-select" value={statusFilter()} onChange={(e) => setStatusFilter(e.currentTarget.value as GameStatus | 'all')}>
                        <option value="all">All Games</option>
                        <option value="scheduled">Scheduled</option>
                        <option value="completed">Completed</option>
                    </select>
                </div>
                <div class="gmt-filter-group">
                    <span class="gmt-filter-label">Team</span>
                    <select class="gmt-select" value={teamFilter()} onChange={(e) => { const val = e.currentTarget.value; setTeamFilter(val === 'all' ? 'all' : parseInt(val, 10)); }}>
                        <option value="all">All Teams</option>
                        <For each={teams()}>
                            {(team) => <option value={team.id}>{team.name}</option>}
                        </For>
                    </select>
                </div>
                <div class="gmt-filter-group">
                    <span class="gmt-filter-label">Search</span>
                    <div class="gmt-search-wrapper">
                        <input type="text" class="gmt-search" placeholder="Search teams..." value={searchQuery()} onInput={(e) => setSearchQuery(e.currentTarget.value)} />
                        <span class="gmt-search-icon"><IconSearch /></span>
                    </div>
                </div>
                <div class="gmt-filter-group" style="margin-left: auto; justify-content: flex-end;">
                    <span class="gmt-filter-label">&nbsp;</span>
                    <button class="gmt-refresh-btn" onClick={() => refetchGames()}><IconRefresh />Refresh</button>
                </div>
            </div>

            <Show when={!games.loading} fallback={<div class="gmt-loading"><div class="gmt-spinner" />Loading games...</div>}>
                <Show
                    when={filteredGames().length > 0}
                    fallback={<div class="gmt-empty"><IconCalendar /><div style="margin-top:0.75rem;">No games found</div></div>}
                >
                    <PaginationBar />
                    <div class="gmt-games-list">
                        <For each={paginatedGames()}>
                            {(game) => {
                                const date = new Date(game.gameTime);
                                const homeWins = game.status === 'completed' && game.homeScore > game.awayScore;
                                const awayWins = game.status === 'completed' && game.awayScore > game.homeScore;
                                return (
                                    <div class="gmt-game-card" onClick={() => setSelectedGameId(game.id)}>
                                        <div class="gmt-game-date">
                                            <div class="gmt-game-date-day">{date.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                                            <div class="gmt-game-date-num">{date.getDate()}</div>
                                            <div class="gmt-game-date-month">{date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</div>
                                        </div>
                                        <div class="gmt-game-matchup">
                                            <div class="gmt-team">
                                                <div class="gmt-team-name">{game.homeTeamName ?? `Team ${game.homeTeamId}`}</div>
                                                <div class={`gmt-team-score ${homeWins ? 'winner' : ''}`}>{game.status !== 'scheduled' ? game.homeScore : '-'}</div>
                                            </div>
                                            <div class="gmt-vs">vs</div>
                                            <div class="gmt-team">
                                                <div class="gmt-team-name">{game.awayTeamName ?? `Team ${game.awayTeamId}`}</div>
                                                <div class={`gmt-team-score ${awayWins ? 'winner' : ''}`}>{game.status !== 'scheduled' ? game.awayScore : '-'}</div>
                                            </div>
                                        </div>
                                        <div class="gmt-game-status" style={`background: ${statusColor(game.status)}18; color: ${statusColor(game.status)}; border: 1px solid ${statusColor(game.status)}30;`}>
                                            {statusLabel(game.status)}
                                        </div>
                                    </div>
                                );
                            }}
                        </For>
                    </div>
                    <PaginationBar />
                </Show>
            </Show>

            <Show when={selectedGameId() !== null}>
                <GameDetailModal
                    gameId={selectedGameId()!}
                    onClose={() => setSelectedGameId(null)}
                    onDeleted={() => {
                        setSelectedGameId(null);
                        refetchGames();
                    }}
                />
            </Show>
        </>
    );
}
