import {
    createSignal,
    createResource,
    createMemo,
    For,
    Show,
    batch,
    type JSX,
} from 'solid-js';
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
    Team,
} from '@/types';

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

const IconClock = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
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

const formatDate = (iso: string): string => {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
};

const formatTime = (iso: string): string => {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    });
};

const formatDateTime = (iso: string): string => `${formatDate(iso)} at ${formatTime(iso)}`;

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

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
    onClose: () => void;
}

// ─── Local Player Score Type ──────────────────────────────────────────────────

interface LocalPlayerScore {
    userId: number;
    firstName: string;
    lastName: string;
    jerseyNumber?: number;
    score: number;
    detailId?: number; // if exists in DB
    dirty: boolean;    // changed from DB value
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function GameManagementModal(props: Props): JSX.Element {
    // ── View state ───────────────────────────────────────────────────────────
    const [view, setView] = createSignal<'list' | 'detail'>('list');
    const [selectedGameId, setSelectedGameId] = createSignal<number | null>(null);

    // ── List filters ─────────────────────────────────────────────────────────
    const [statusFilter, setStatusFilter] = createSignal<GameStatus | 'all'>('all');
    const [teamFilter, setTeamFilter] = createSignal<number | 'all'>('all');
    const [searchQuery, setSearchQuery] = createSignal('');

    // ── Remote data ──────────────────────────────────────────────────────────
    const [games, { refetch: refetchGames }] = createResource(fetchAllGames);
    const [teams] = createResource(fetchTeamsWithPlayers);

    // Build team map for quick lookups
    const teamMap = createMemo(() => {
        const t = teams();
        if (!t) return new Map<number, Team>();
        return new Map(t.map((team) => [team.id, team]));
    });

    // ── Detail view data ─────────────────────────────────────────────────────
    const [selectedGame, setSelectedGame] = createSignal<AdminGame | null>(null);
    const [homeRoster, setHomeRoster] = createSignal<Player[]>([]);
    const [awayRoster, setAwayRoster] = createSignal<Player[]>([]);

    // ── Edit state for detail view ───────────────────────────────────────────
    const [homeScore, setHomeScore] = createSignal(0);
    const [awayScore, setAwayScore] = createSignal(0);
    const [gameStatus, setGameStatus] = createSignal<GameStatus>('scheduled');
    const [gameTime, setGameTime] = createSignal('');

    // Player stats state - keyed by playerId
    const [homePlayerScores, setHomePlayerScores] = createSignal<LocalPlayerScore[]>([]);
    const [awayPlayerScores, setAwayPlayerScores] = createSignal<LocalPlayerScore[]>([]);

    // ── Loading/error states ─────────────────────────────────────────────────
    const [detailLoading, setDetailLoading] = createSignal(false);
    const [saving, setSaving] = createSignal(false);
    const [saveError, setSaveError] = createSignal('');
    const [saveSuccess, setSaveSuccess] = createSignal(false);
    const [deleting, setDeleting] = createSignal(false);
    const [deleteConfirm, setDeleteConfirm] = createSignal(false);

    // ── Computed: filtered games ─────────────────────────────────────────────
    const filteredGames = createMemo(() => {
        const all = games();
        if (!all) return [];

        let result = [...all];

        // Status filter
        const sf = statusFilter();
        if (sf !== 'all') {
            result = result.filter((g) => g.status === sf);
        }

        // Team filter
        const tf = teamFilter();
        if (tf !== 'all') {
            result = result.filter((g) => g.homeTeamId === tf || g.awayTeamId === tf);
        }

        // Search query (team names)
        const q = searchQuery().toLowerCase().trim();
        if (q) {
            result = result.filter((g) => {
                const home = g.homeTeamName?.toLowerCase() ?? '';
                const away = g.awayTeamName?.toLowerCase() ?? '';
                return home.includes(q) || away.includes(q);
            });
        }

        // Sort by date descending (most recent first)
        result.sort((a, b) => new Date(b.gameTime).getTime() - new Date(a.gameTime).getTime());

        return result;
    });

    // ── Computed: validation ─────────────────────────────────────────────────
    const homeStatsTotal = createMemo(() =>
        homePlayerScores().reduce((sum, p) => sum + p.score, 0)
    );

    const awayStatsTotal = createMemo(() =>
        awayPlayerScores().reduce((sum, p) => sum + p.score, 0)
    );

    const homeValid = createMemo(() => homeStatsTotal() === homeScore());
    const awayValid = createMemo(() => awayStatsTotal() === awayScore());
    const canSave = createMemo(() => homeValid() && awayValid());

    // ── Open detail view ─────────────────────────────────────────────────────
    const openDetail = async (gameId: number) => {
        setSelectedGameId(gameId);
        setDetailLoading(true);
        setSaveError('');
        setSaveSuccess(false);
        setDeleteConfirm(false);

        try {
            // Fetch game details
            const game = await fetchGameById(gameId);
            setSelectedGame(game);
            setHomeScore(game.homeScore);
            setAwayScore(game.awayScore);
            setGameStatus(game.status);
            setGameTime(toLocalDateTimeInput(game.gameTime));

            // Fetch rosters for both teams
            const [homeR, awayR] = await Promise.all([
                fetchTeamRoster(game.homeTeamId),
                fetchTeamRoster(game.awayTeamId),
            ]);
            setHomeRoster(homeR);
            setAwayRoster(awayR);

            // Build player scores from existing stats + roster
            const existingHomeStats = game.homeStats ?? [];
            const existingAwayStats = game.awayStats ?? [];

            // Create maps for quick lookup
            const homeStatsMap = new Map(existingHomeStats.map((s) => [s.userId, s]));
            const awayStatsMap = new Map(existingAwayStats.map((s) => [s.userId, s]));

            // Build home player scores
            const homePScores: LocalPlayerScore[] = homeR.map((p) => {
                const stat = homeStatsMap.get(p.userId);
                return {
                    userId: p.userId,
                    firstName: p.firstName,
                    lastName: p.lastName,
                    jerseyNumber: p.jerseyNumber,
                    score: stat?.score ?? 0,
                    detailId: stat?.id,
                    dirty: false,
                };
            });

            // Build away player scores
            const awayPScores: LocalPlayerScore[] = awayR.map((p) => {
                const stat = awayStatsMap.get(p.userId);
                return {
                    userId: p.userId,
                    firstName: p.firstName,
                    lastName: p.lastName,
                    jerseyNumber: p.jerseyNumber,
                    score: stat?.score ?? 0,
                    detailId: stat?.id,
                    dirty: false,
                };
            });

            // Sort by jersey number, then name
            const sortPlayers = (a: LocalPlayerScore, b: LocalPlayerScore) => {
                if (a.jerseyNumber !== undefined && b.jerseyNumber !== undefined) {
                    return a.jerseyNumber - b.jerseyNumber;
                }
                if (a.jerseyNumber !== undefined) return -1;
                if (b.jerseyNumber !== undefined) return 1;
                return `${a.lastName}${a.firstName}`.localeCompare(`${b.lastName}${b.firstName}`);
            };

            setHomePlayerScores(homePScores.sort(sortPlayers));
            setAwayPlayerScores(awayPScores.sort(sortPlayers));

            setView('detail');
        } catch (err) {
            setSaveError(err instanceof ApiError ? err.message : 'Failed to load game details');
        } finally {
            setDetailLoading(false);
        }
    };

    // ── Update player score ──────────────────────────────────────────────────
    const updatePlayerScore = (team: 'home' | 'away', userId: number, score: number) => {
        const setter = team === 'home' ? setHomePlayerScores : setAwayPlayerScores;
        setter((prev) =>
            prev.map((p) =>
                p.userId === userId ? { ...p, score, dirty: true } : p
            )
        );
    };

    // ── Save game ────────────────────────────────────────────────────────────
    const handleSave = async () => {
        const game = selectedGame();
        if (!game || !canSave()) return;

        setSaving(true);
        setSaveError('');
        setSaveSuccess(false);

        try {
            // 1. Update game score/status/time
            await updateGame(game.id, {
                homeTeamId: game.homeTeamId,
                awayTeamId: game.awayTeamId,
                homeScore: homeScore(),
                awayScore: awayScore(),
                status: gameStatus(),
                gameTime: new Date(gameTime()).toISOString(),
            });

            // 2. Update player stats
            // Process home team
            for (const p of homePlayerScores()) {
                if (p.score > 0) {
                    if (p.detailId) {
                        // Update existing
                        await updateGameDetail(p.detailId, {
                            gameId: game.id,
                            userId: p.userId,
                            score: p.score,
                        });
                    } else {
                        // Create new
                        const created = await createGameDetail({
                            gameId: game.id,
                            userId: p.userId,
                            score: p.score,
                        });
                        // Update local state with new detailId
                        setHomePlayerScores((prev) =>
                            prev.map((ps) =>
                                ps.userId === p.userId ? { ...ps, detailId: created.id, dirty: false } : ps
                            )
                        );
                    }
                } else if (p.detailId && p.score === 0) {
                    // Delete if score is 0 and had a record
                    await deleteGameDetail(p.detailId);
                    setHomePlayerScores((prev) =>
                        prev.map((ps) =>
                            ps.userId === p.userId ? { ...ps, detailId: undefined, dirty: false } : ps
                        )
                    );
                }
            }

            // Process away team
            for (const p of awayPlayerScores()) {
                if (p.score > 0) {
                    if (p.detailId) {
                        await updateGameDetail(p.detailId, {
                            gameId: game.id,
                            userId: p.userId,
                            score: p.score,
                        });
                    } else {
                        const created = await createGameDetail({
                            gameId: game.id,
                            userId: p.userId,
                            score: p.score,
                        });
                        setAwayPlayerScores((prev) =>
                            prev.map((ps) =>
                                ps.userId === p.userId ? { ...ps, detailId: created.id, dirty: false } : ps
                            )
                        );
                    }
                } else if (p.detailId && p.score === 0) {
                    await deleteGameDetail(p.detailId);
                    setAwayPlayerScores((prev) =>
                        prev.map((ps) =>
                            ps.userId === p.userId ? { ...ps, detailId: undefined, dirty: false } : ps
                        )
                    );
                }
            }

            // Mark all as clean
            setHomePlayerScores((prev) => prev.map((p) => ({ ...p, dirty: false })));
            setAwayPlayerScores((prev) => prev.map((p) => ({ ...p, dirty: false })));

            setSaveSuccess(true);
            refetchGames();

            // Clear success after 3s
            setTimeout(() => setSaveSuccess(false), 3000);
        } catch (err) {
            setSaveError(err instanceof ApiError ? err.message : 'Failed to save game');
        } finally {
            setSaving(false);
        }
    };

    // ── Delete game ──────────────────────────────────────────────────────────
    const handleDelete = async () => {
        const game = selectedGame();
        if (!game) return;

        setDeleting(true);
        setSaveError('');

        try {
            await deleteGame(game.id);
            refetchGames();
            backToList();
        } catch (err) {
            setSaveError(err instanceof ApiError ? err.message : 'Failed to delete game');
        } finally {
            setDeleting(false);
            setDeleteConfirm(false);
        }
    };

    // ── Back to list ─────────────────────────────────────────────────────────
    const backToList = () => {
        batch(() => {
            setView('list');
            setSelectedGameId(null);
            setSelectedGame(null);
            setSaveError('');
            setSaveSuccess(false);
            setDeleteConfirm(false);
        });
    };

    // ─── Render ──────────────────────────────────────────────────────────────

    return (
        <>
            <style>{`
        .gmm-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.75);
          backdrop-filter: blur(4px);
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1rem;
          animation: gmmFadeIn 0.2s ease-out;
        }

        @keyframes gmmFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .gmm-modal {
          background: linear-gradient(165deg, #0f2133 0%, #0a1628 100%);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 20px;
          width: 100%;
          max-width: 900px;
          max-height: 90vh;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-shadow:
            0 25px 50px -12px rgba(0, 0, 0, 0.5),
            0 0 0 1px rgba(255, 255, 255, 0.05) inset;
          animation: gmmSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }

        @keyframes gmmSlideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        .gmm-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 1.25rem 1.5rem;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          background: rgba(0, 0, 0, 0.2);
        }

        .gmm-header-left {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .gmm-back-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: rgba(255, 255, 255, 0.6);
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .gmm-back-btn:hover {
          background: rgba(255, 255, 255, 0.1);
          color: rgba(255, 255, 255, 0.9);
        }

        .gmm-title {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.35rem;
          font-weight: 700;
          color: #fff;
          letter-spacing: 0.03em;
          text-transform: uppercase;
        }

        .gmm-close-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: transparent;
          border: none;
          color: rgba(255, 255, 255, 0.4);
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .gmm-close-btn:hover {
          background: rgba(255, 255, 255, 0.08);
          color: rgba(255, 255, 255, 0.9);
        }

        .gmm-body {
          flex: 1;
          overflow-y: auto;
          padding: 1.5rem;
        }

        /* ── List View ── */
        .gmm-filters {
          display: flex;
          flex-wrap: wrap;
          gap: 0.75rem;
          margin-bottom: 1.25rem;
        }

        .gmm-filter-group {
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
        }

        .gmm-filter-label {
          font-size: 0.7rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: rgba(255, 255, 255, 0.4);
        }

        .gmm-select,
        .gmm-search {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 8px;
          padding: 0.5rem 0.75rem;
          font-size: 0.85rem;
          color: #fff;
          outline: none;
          transition: border-color 0.15s ease;
          min-width: 140px;
        }

        .gmm-select:focus,
        .gmm-search:focus {
          border-color: rgba(212, 185, 63, 0.5);
        }

        .gmm-select option {
          background: #0f2133;
        }

        .gmm-search {
          min-width: 200px;
        }

        .gmm-search-wrapper {
          position: relative;
        }

        .gmm-search-icon {
          position: absolute;
          right: 0.75rem;
          top: 50%;
          transform: translateY(-50%);
          color: rgba(255, 255, 255, 0.3);
          pointer-events: none;
        }

        .gmm-games-list {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .gmm-game-card {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.07);
          border-radius: 12px;
          padding: 1rem 1.25rem;
          display: flex;
          align-items: center;
          gap: 1rem;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .gmm-game-card:hover {
          background: rgba(255, 255, 255, 0.06);
          border-color: rgba(255, 255, 255, 0.12);
          transform: translateX(2px);
        }

        .gmm-game-date {
          min-width: 100px;
          text-align: center;
        }

        .gmm-game-date-day {
          font-size: 0.7rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: rgba(255, 255, 255, 0.4);
        }

        .gmm-game-date-num {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.5rem;
          font-weight: 700;
          color: #fff;
          line-height: 1.1;
        }

        .gmm-game-date-month {
          font-size: 0.75rem;
          color: rgba(255, 255, 255, 0.5);
        }

        .gmm-game-matchup {
          flex: 1;
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .gmm-team {
          flex: 1;
          text-align: center;
        }

        .gmm-team-name {
          font-size: 0.9rem;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.85);
        }

        .gmm-team-score {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.75rem;
          font-weight: 700;
          color: #fff;
          line-height: 1;
        }

        .gmm-team-score.winner {
          color: #6fcf97;
        }

        .gmm-vs {
          font-size: 0.7rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: rgba(255, 255, 255, 0.25);
        }

        .gmm-game-status {
          font-size: 0.68rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          padding: 0.25rem 0.6rem;
          border-radius: 4px;
          white-space: nowrap;
        }

        .gmm-empty {
          text-align: center;
          padding: 3rem 1rem;
          color: rgba(255, 255, 255, 0.4);
        }

        .gmm-empty-icon {
          width: 48px;
          height: 48px;
          margin: 0 auto 1rem;
          opacity: 0.3;
        }

        /* ── Detail View ── */
        .gmm-detail-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 1.5rem;
          padding-bottom: 1rem;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }

        .gmm-detail-datetime {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .gmm-datetime-display {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          color: rgba(255, 255, 255, 0.6);
          font-size: 0.9rem;
        }

        .gmm-datetime-input {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 8px;
          padding: 0.5rem 0.75rem;
          font-size: 0.85rem;
          color: #fff;
          outline: none;
          transition: border-color 0.15s ease;
        }

        .gmm-datetime-input:focus {
          border-color: rgba(212, 185, 63, 0.5);
        }

        .gmm-status-selector {
          display: flex;
          gap: 0.5rem;
        }

        .gmm-status-btn {
          font-size: 0.72rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          padding: 0.4rem 0.8rem;
          border-radius: 6px;
          border: 1px solid transparent;
          cursor: pointer;
          transition: all 0.15s ease;
          background: rgba(255, 255, 255, 0.05);
          color: rgba(255, 255, 255, 0.5);
        }

        .gmm-status-btn:hover {
          background: rgba(255, 255, 255, 0.08);
        }

        .gmm-status-btn.active {
          border-color: currentColor;
        }

        /* ── Score Panel ── */
        .gmm-score-panel {
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          gap: 1.5rem;
          align-items: center;
          margin-bottom: 2rem;
          padding: 1.5rem;
          background: rgba(0, 0, 0, 0.2);
          border-radius: 16px;
          border: 1px solid rgba(255, 255, 255, 0.06);
        }

        .gmm-score-team {
          text-align: center;
        }

        .gmm-score-team-name {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.1rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: rgba(255, 255, 255, 0.7);
          margin-bottom: 0.75rem;
        }

        .gmm-score-input-wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
        }

        .gmm-score-btn {
          width: 36px;
          height: 36px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: rgba(255, 255, 255, 0.7);
          font-size: 1.25rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .gmm-score-btn:hover {
          background: rgba(255, 255, 255, 0.12);
          color: #fff;
        }

        .gmm-score-input {
          width: 80px;
          text-align: center;
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 3rem;
          font-weight: 700;
          color: #fff;
          background: transparent;
          border: none;
          border-bottom: 2px solid rgba(255, 255, 255, 0.2);
          outline: none;
          transition: border-color 0.15s ease;
        }

        .gmm-score-input:focus {
          border-color: #d4b93f;
        }

        .gmm-score-input::-webkit-inner-spin-button,
        .gmm-score-input::-webkit-outer-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }

        .gmm-score-divider {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 2rem;
          font-weight: 300;
          color: rgba(255, 255, 255, 0.2);
        }

        /* ── Player Stats ── */
        .gmm-stats-section {
          margin-bottom: 2rem;
        }

        .gmm-stats-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 1rem;
        }

        .gmm-stats-title {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 0.85rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: rgba(255, 255, 255, 0.4);
        }

        .gmm-stats-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.5rem;
        }

        @media (max-width: 640px) {
          .gmm-stats-grid {
            grid-template-columns: 1fr;
          }
        }

        .gmm-stats-column {
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid rgba(255, 255, 255, 0.06);
          border-radius: 12px;
          overflow: hidden;
        }

        .gmm-stats-column-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.75rem 1rem;
          background: rgba(0, 0, 0, 0.2);
          border-bottom: 1px solid rgba(255, 255, 255, 0.06);
        }

        .gmm-stats-column-team {
          font-size: 0.8rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: rgba(255, 255, 255, 0.7);
        }

        .gmm-stats-column-total {
          font-size: 0.75rem;
          font-weight: 600;
          padding: 0.2rem 0.5rem;
          border-radius: 4px;
        }

        .gmm-stats-column-total.valid {
          background: rgba(111, 207, 151, 0.15);
          color: #6fcf97;
        }

        .gmm-stats-column-total.invalid {
          background: rgba(235, 87, 87, 0.15);
          color: #eb5757;
        }

        .gmm-stats-list {
          max-height: 300px;
          overflow-y: auto;
        }

        .gmm-player-row {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.6rem 1rem;
          border-bottom: 1px solid rgba(255, 255, 255, 0.04);
          transition: background 0.1s ease;
        }

        .gmm-player-row:last-child {
          border-bottom: none;
        }

        .gmm-player-row:hover {
          background: rgba(255, 255, 255, 0.03);
        }

        .gmm-player-jersey {
          width: 28px;
          height: 28px;
          border-radius: 6px;
          background: rgba(212, 185, 63, 0.1);
          border: 1px solid rgba(212, 185, 63, 0.2);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.72rem;
          font-weight: 700;
          color: #d4b93f;
          flex-shrink: 0;
        }

        .gmm-player-jersey.no-number {
          background: rgba(255, 255, 255, 0.05);
          border-color: rgba(255, 255, 255, 0.1);
          color: rgba(255, 255, 255, 0.3);
        }

        .gmm-player-name {
          flex: 1;
          font-size: 0.85rem;
          color: rgba(255, 255, 255, 0.8);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .gmm-player-score-input {
          width: 50px;
          text-align: center;
          font-size: 0.9rem;
          font-weight: 600;
          color: #fff;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 6px;
          padding: 0.35rem;
          outline: none;
          transition: all 0.15s ease;
        }

        .gmm-player-score-input:focus {
          border-color: rgba(212, 185, 63, 0.5);
          background: rgba(255, 255, 255, 0.08);
        }

        .gmm-player-score-input::-webkit-inner-spin-button,
        .gmm-player-score-input::-webkit-outer-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }

        /* ── Footer / Actions ── */
        .gmm-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 1rem 1.5rem;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          background: rgba(0, 0, 0, 0.2);
        }

        .gmm-footer-left {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .gmm-delete-btn {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.5rem 0.9rem;
          border-radius: 8px;
          background: rgba(235, 87, 87, 0.1);
          border: 1px solid rgba(235, 87, 87, 0.2);
          color: #eb5757;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .gmm-delete-btn:hover {
          background: rgba(235, 87, 87, 0.2);
          border-color: rgba(235, 87, 87, 0.4);
        }

        .gmm-delete-confirm {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .gmm-delete-confirm-text {
          font-size: 0.8rem;
          color: #eb5757;
        }

        .gmm-delete-confirm-btn {
          padding: 0.4rem 0.8rem;
          border-radius: 6px;
          font-size: 0.75rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .gmm-delete-confirm-btn.yes {
          background: #eb5757;
          border: none;
          color: #fff;
        }

        .gmm-delete-confirm-btn.no {
          background: transparent;
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: rgba(255, 255, 255, 0.6);
        }

        .gmm-footer-right {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .gmm-validation-msg {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          font-size: 0.78rem;
          color: #eb5757;
        }

        .gmm-save-btn {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.6rem 1.25rem;
          border-radius: 8px;
          background: #d4b93f;
          border: none;
          color: #000;
          font-size: 0.85rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .gmm-save-btn:hover:not(:disabled) {
          background: #e5ca50;
        }

        .gmm-save-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .gmm-save-btn.success {
          background: #6fcf97;
        }

        .gmm-error-banner {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.75rem 1rem;
          background: rgba(235, 87, 87, 0.1);
          border: 1px solid rgba(235, 87, 87, 0.2);
          border-radius: 8px;
          margin-bottom: 1rem;
          color: #eb5757;
          font-size: 0.85rem;
        }

        .gmm-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 4rem;
          color: rgba(255, 255, 255, 0.5);
        }

        .gmm-spinner {
          width: 24px;
          height: 24px;
          border: 2px solid rgba(212, 185, 63, 0.2);
          border-top-color: #d4b93f;
          border-radius: 50%;
          animation: gmmSpin 0.8s linear infinite;
          margin-right: 0.75rem;
        }

        @keyframes gmmSpin {
          to { transform: rotate(360deg); }
        }

        .gmm-refresh-btn {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.4rem 0.7rem;
          border-radius: 6px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: rgba(255, 255, 255, 0.6);
          font-size: 0.75rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .gmm-refresh-btn:hover {
          background: rgba(255, 255, 255, 0.08);
          color: rgba(255, 255, 255, 0.9);
        }
      `}</style>

            <div class="gmm-overlay" onClick={(e) => e.target === e.currentTarget && props.onClose()}>
                <div class="gmm-modal">
                    {/* Header */}
                    <div class="gmm-header">
                        <div class="gmm-header-left">
                            <Show when={view() === 'detail'}>
                                <button class="gmm-back-btn" onClick={backToList}>
                                    <IconChevronLeft />
                                </button>
                            </Show>
                            <span class="gmm-title">
                                {view() === 'list' ? 'Game Management' : 'Edit Game'}
                            </span>
                        </div>
                        <button class="gmm-close-btn" onClick={props.onClose}>
                            <IconX />
                        </button>
                    </div>

                    {/* Body */}
                    <div class="gmm-body">
                        <Show when={view() === 'list'}>
                            {/* ── List View ── */}

                            {/* Filters */}
                            <div class="gmm-filters">
                                <div class="gmm-filter-group">
                                    <span class="gmm-filter-label">Status</span>
                                    <select
                                        class="gmm-select"
                                        value={statusFilter()}
                                        onChange={(e) => setStatusFilter(e.currentTarget.value as GameStatus | 'all')}
                                    >
                                        <option value="all">All Games</option>
                                        <option value="scheduled">Scheduled</option>
                                        <option value="completed">Completed</option>
                                    </select>
                                </div>

                                <div class="gmm-filter-group">
                                    <span class="gmm-filter-label">Team</span>
                                    <select
                                        class="gmm-select"
                                        value={teamFilter()}
                                        onChange={(e) => {
                                            const val = e.currentTarget.value;
                                            setTeamFilter(val === 'all' ? 'all' : parseInt(val, 10));
                                        }}
                                    >
                                        <option value="all">All Teams</option>
                                        <For each={teams()}>
                                            {(team) => (
                                                <option value={team.id}>{team.name}</option>
                                            )}
                                        </For>
                                    </select>
                                </div>

                                <div class="gmm-filter-group">
                                    <span class="gmm-filter-label">Search</span>
                                    <div class="gmm-search-wrapper">
                                        <input
                                            type="text"
                                            class="gmm-search"
                                            placeholder="Search teams..."
                                            value={searchQuery()}
                                            onInput={(e) => setSearchQuery(e.currentTarget.value)}
                                        />
                                        <span class="gmm-search-icon"><IconSearch /></span>
                                    </div>
                                </div>

                                <div class="gmm-filter-group" style="margin-left: auto; justify-content: flex-end;">
                                    <span class="gmm-filter-label">&nbsp;</span>
                                    <button class="gmm-refresh-btn" onClick={() => refetchGames()}>
                                        <IconRefresh />
                                        Refresh
                                    </button>
                                </div>
                            </div>

                            {/* Games List */}
                            <Show
                                when={!games.loading}
                                fallback={
                                    <div class="gmm-loading">
                                        <div class="gmm-spinner" />
                                        Loading games...
                                    </div>
                                }
                            >
                                <Show
                                    when={filteredGames().length > 0}
                                    fallback={
                                        <div class="gmm-empty">
                                            <IconCalendar />
                                            <div>No games found</div>
                                        </div>
                                    }
                                >
                                    <div class="gmm-games-list">
                                        <For each={filteredGames()}>
                                            {(game) => {
                                                const date = new Date(game.gameTime);
                                                const homeWins = game.status === 'completed' && game.homeScore > game.awayScore;
                                                const awayWins = game.status === 'completed' && game.awayScore > game.homeScore;

                                                return (
                                                    <div class="gmm-game-card" onClick={() => openDetail(game.id)}>
                                                        <div class="gmm-game-date">
                                                            <div class="gmm-game-date-day">
                                                                {date.toLocaleDateString('en-US', { weekday: 'short' })}
                                                            </div>
                                                            <div class="gmm-game-date-num">{date.getDate()}</div>
                                                            <div class="gmm-game-date-month">
                                                                {date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                                                            </div>
                                                        </div>

                                                        <div class="gmm-game-matchup">
                                                            <div class="gmm-team">
                                                                <div class="gmm-team-name">{game.homeTeamName ?? `Team ${game.homeTeamId}`}</div>
                                                                <div class={`gmm-team-score ${homeWins ? 'winner' : ''}`}>
                                                                    {game.status !== 'scheduled' ? game.homeScore : '-'}
                                                                </div>
                                                            </div>

                                                            <div class="gmm-vs">vs</div>

                                                            <div class="gmm-team">
                                                                <div class="gmm-team-name">{game.awayTeamName ?? `Team ${game.awayTeamId}`}</div>
                                                                <div class={`gmm-team-score ${awayWins ? 'winner' : ''}`}>
                                                                    {game.status !== 'scheduled' ? game.awayScore : '-'}
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div
                                                            class="gmm-game-status"
                                                            style={`background: ${statusColor(game.status)}18; color: ${statusColor(game.status)}; border: 1px solid ${statusColor(game.status)}30;`}
                                                        >
                                                            {statusLabel(game.status)}
                                                        </div>
                                                    </div>
                                                );
                                            }}
                                        </For>
                                    </div>
                                </Show>
                            </Show>
                        </Show>

                        <Show when={view() === 'detail'}>
                            {/* ── Detail View ── */}
                            <Show
                                when={!detailLoading()}
                                fallback={
                                    <div class="gmm-loading">
                                        <div class="gmm-spinner" />
                                        Loading game details...
                                    </div>
                                }
                            >
                                <Show when={selectedGame()}>
                                    {(game) => (
                                        <>
                                            {/* Error Banner */}
                                            <Show when={saveError()}>
                                                <div class="gmm-error-banner">
                                                    <IconAlertTriangle />
                                                    {saveError()}
                                                </div>
                                            </Show>

                                            {/* Date/Time and Status */}
                                            <div class="gmm-detail-header">
                                                <div class="gmm-detail-datetime">
                                                    <div class="gmm-datetime-display">
                                                        <IconCalendar />
                                                        <input
                                                            type="datetime-local"
                                                            class="gmm-datetime-input"
                                                            value={gameTime()}
                                                            onInput={(e) => setGameTime(e.currentTarget.value)}
                                                        />
                                                    </div>
                                                </div>

                                                <div class="gmm-status-selector">
                                                    <button
                                                        class={`gmm-status-btn ${gameStatus() === 'scheduled' ? 'active' : ''}`}
                                                        style={gameStatus() === 'scheduled' ? `color: ${statusColor('scheduled')};` : ''}
                                                        onClick={() => setGameStatus('scheduled')}
                                                    >
                                                        Scheduled
                                                    </button>
                                                    <button
                                                        class={`gmm-status-btn ${gameStatus() === 'completed' ? 'active' : ''}`}
                                                        style={gameStatus() === 'completed' ? `color: ${statusColor('completed')};` : ''}
                                                        onClick={() => setGameStatus('completed')}
                                                    >
                                                        Completed
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Score Panel */}
                                            <div class="gmm-score-panel">
                                                <div class="gmm-score-team">
                                                    <div class="gmm-score-team-name">{game().homeTeamName ?? 'Home'}</div>
                                                    <div class="gmm-score-input-wrapper">
                                                        <button
                                                            class="gmm-score-btn"
                                                            onClick={() => setHomeScore((s) => Math.max(0, s - 1))}
                                                        >
                                                            -
                                                        </button>
                                                        <input
                                                            type="number"
                                                            class="gmm-score-input"
                                                            min="0"
                                                            value={homeScore()}
                                                            onInput={(e) => setHomeScore(Math.max(0, parseInt(e.currentTarget.value) || 0))}
                                                        />
                                                        <button
                                                            class="gmm-score-btn"
                                                            onClick={() => setHomeScore((s) => s + 1)}
                                                        >
                                                            +
                                                        </button>
                                                    </div>
                                                </div>

                                                <div class="gmm-score-divider">:</div>

                                                <div class="gmm-score-team">
                                                    <div class="gmm-score-team-name">{game().awayTeamName ?? 'Away'}</div>
                                                    <div class="gmm-score-input-wrapper">
                                                        <button
                                                            class="gmm-score-btn"
                                                            onClick={() => setAwayScore((s) => Math.max(0, s - 1))}
                                                        >
                                                            -
                                                        </button>
                                                        <input
                                                            type="number"
                                                            class="gmm-score-input"
                                                            min="0"
                                                            value={awayScore()}
                                                            onInput={(e) => setAwayScore(Math.max(0, parseInt(e.currentTarget.value) || 0))}
                                                        />
                                                        <button
                                                            class="gmm-score-btn"
                                                            onClick={() => setAwayScore((s) => s + 1)}
                                                        >
                                                            +
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Player Stats */}
                                            <div class="gmm-stats-section">
                                                <div class="gmm-stats-header">
                                                    <span class="gmm-stats-title">Player Stats</span>
                                                </div>

                                                <div class="gmm-stats-grid">
                                                    {/* Home Team Column */}
                                                    <div class="gmm-stats-column">
                                                        <div class="gmm-stats-column-header">
                                                            <span class="gmm-stats-column-team">{game().homeTeamName ?? 'Home'}</span>
                                                            <span class={`gmm-stats-column-total ${homeValid() ? 'valid' : 'invalid'}`}>
                                                                {homeStatsTotal()} / {homeScore()}
                                                            </span>
                                                        </div>
                                                        <div class="gmm-stats-list">
                                                            <For each={homePlayerScores()}>
                                                                {(player) => (
                                                                    <div class="gmm-player-row">
                                                                        <div class={`gmm-player-jersey ${player.jerseyNumber === undefined ? 'no-number' : ''}`}>
                                                                            {player.jerseyNumber ?? '—'}
                                                                        </div>
                                                                        <span class="gmm-player-name">
                                                                            {player.firstName} {player.lastName}
                                                                        </span>
                                                                        <input
                                                                            type="number"
                                                                            class="gmm-player-score-input"
                                                                            min="0"
                                                                            value={player.score}
                                                                            onInput={(e) =>
                                                                                updatePlayerScore('home', player.userId, Math.max(0, parseInt(e.currentTarget.value) || 0))
                                                                            }
                                                                        />
                                                                    </div>
                                                                )}
                                                            </For>
                                                            <Show when={homePlayerScores().length === 0}>
                                                                <div class="gmm-player-row" style="justify-content: center; color: rgba(255,255,255,0.4);">
                                                                    No players on roster
                                                                </div>
                                                            </Show>
                                                        </div>
                                                    </div>

                                                    {/* Away Team Column */}
                                                    <div class="gmm-stats-column">
                                                        <div class="gmm-stats-column-header">
                                                            <span class="gmm-stats-column-team">{game().awayTeamName ?? 'Away'}</span>
                                                            <span class={`gmm-stats-column-total ${awayValid() ? 'valid' : 'invalid'}`}>
                                                                {awayStatsTotal()} / {awayScore()}
                                                            </span>
                                                        </div>
                                                        <div class="gmm-stats-list">
                                                            <For each={awayPlayerScores()}>
                                                                {(player) => (
                                                                    <div class="gmm-player-row">
                                                                        <div class={`gmm-player-jersey ${player.jerseyNumber === undefined ? 'no-number' : ''}`}>
                                                                            {player.jerseyNumber ?? '—'}
                                                                        </div>
                                                                        <span class="gmm-player-name">
                                                                            {player.firstName} {player.lastName}
                                                                        </span>
                                                                        <input
                                                                            type="number"
                                                                            class="gmm-player-score-input"
                                                                            min="0"
                                                                            value={player.score}
                                                                            onInput={(e) =>
                                                                                updatePlayerScore('away', player.userId, Math.max(0, parseInt(e.currentTarget.value) || 0))
                                                                            }
                                                                        />
                                                                    </div>
                                                                )}
                                                            </For>
                                                            <Show when={awayPlayerScores().length === 0}>
                                                                <div class="gmm-player-row" style="justify-content: center; color: rgba(255,255,255,0.4);">
                                                                    No players on roster
                                                                </div>
                                                            </Show>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </Show>
                            </Show>
                        </Show>
                    </div>

                    {/* Footer (detail view only) */}
                    <Show when={view() === 'detail' && selectedGame()}>
                        <div class="gmm-footer">
                            <div class="gmm-footer-left">
                                <Show
                                    when={!deleteConfirm()}
                                    fallback={
                                        <div class="gmm-delete-confirm">
                                            <span class="gmm-delete-confirm-text">Delete this game?</span>
                                            <button
                                                class="gmm-delete-confirm-btn yes"
                                                onClick={handleDelete}
                                                disabled={deleting()}
                                            >
                                                {deleting() ? 'Deleting...' : 'Yes, Delete'}
                                            </button>
                                            <button
                                                class="gmm-delete-confirm-btn no"
                                                onClick={() => setDeleteConfirm(false)}
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    }
                                >
                                    <button class="gmm-delete-btn" onClick={() => setDeleteConfirm(true)}>
                                        <IconTrash />
                                        Delete Game
                                    </button>
                                </Show>
                            </div>

                            <div class="gmm-footer-right">
                                <Show when={!canSave()}>
                                    <div class="gmm-validation-msg">
                                        <IconAlertTriangle />
                                        Player stats must match team scores
                                    </div>
                                </Show>

                                <button
                                    class={`gmm-save-btn ${saveSuccess() ? 'success' : ''}`}
                                    onClick={handleSave}
                                    disabled={!canSave() || saving()}
                                >
                                    <Show when={saveSuccess()} fallback={saving() ? 'Saving...' : 'Save Changes'}>
                                        <IconCheck />
                                        Saved!
                                    </Show>
                                </button>
                            </div>
                        </div>
                    </Show>
                </div>
            </div>
        </>
    );
}
