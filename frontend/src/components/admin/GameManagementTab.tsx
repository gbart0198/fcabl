import {
    createSignal,
    createResource,
    createMemo,
    createEffect,
    For,
    Show,
    type JSX,
} from "solid-js";
import { Portal } from "solid-js/web";
import { ApiError } from "@/api/client";
import { useAuth } from "@/store/auth";
import { enqueueToast } from "@/store/toast";
import {
    fetchAllGames,
    createGame,
} from "@/api/gameAdmin";
import { fetchTeamsWithPlayers } from "@/api/admin";
import type { Game, GameStatus, TeamWithPlayers } from "@/types";
import {
    IconX,
    IconSearch,
  IconCheck,
  IconPlus,
  IconPencil,
  IconGamepad,
  IconTrophy,
} from "@/icons";
import EditGameModal from "@/components/admin/EditGameModal";
import EnterScoreModal from "@/components/admin/EnterScoreModal";
import GameStatsModal from "@/components/schedule/GameStatsModal";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const statusLabel = (status: GameStatus): string => {
    switch (status) {
        case "scheduled":
            return "Scheduled";
        case "completed":
            return "Completed";
        default:
            return status;
    }
};

const statusColor = (status: GameStatus): string => {
    switch (status) {
        case "scheduled":
            return "#1657d6";
        case "completed":
            return "#067647";
        default:
            return "#667085";
    }
};

// ─── Add Game Modal ───────────────────────────────────────────────────────────

const TIME_SLOTS: { value: string; label: string }[] = [
    { value: "17:00", label: "5:00 PM" },
    { value: "18:00", label: "6:00 PM" },
    { value: "19:00", label: "7:00 PM" },
    { value: "20:00", label: "8:00 PM" },
];

interface AddGameModalProps {
    teams: TeamWithPlayers[];
    onClose: () => void;
    onCreated: () => void;
}

function AddGameModal(props: AddGameModalProps): JSX.Element {
    const [homeTeamId, setHomeTeamId] = createSignal<number | "">("");
    const [awayTeamId, setAwayTeamId] = createSignal<number | "">("");
    const [date, setDate] = createSignal("");
    const [time, setTime] = createSignal("");
    const [isPlayoff, setIsPlayoff] = createSignal(false);
    const [createAnother, setCreateAnother] = createSignal(false);
    const [submitting, setSubmitting] = createSignal(false);
    const [justCreated, setJustCreated] = createSignal(false);

    const sameTeamSelected = createMemo(
        () => homeTeamId() !== "" && homeTeamId() === awayTeamId(),
    );
    const canSubmit = createMemo(
        () =>
            homeTeamId() !== "" &&
            awayTeamId() !== "" &&
            !sameTeamSelected() &&
            date() !== "" &&
            time() !== "" &&
            !submitting(),
    );

    const handleSubmit = async (e: Event) => {
        e.preventDefault();
        if (!canSubmit()) return;
        setSubmitting(true);
        setJustCreated(false);
        try {
            const gameTime = new Date(`${date()}T${time()}:00`).toISOString();
            await createGame({
                homeTeamId: homeTeamId() as number,
                awayTeamId: awayTeamId() as number,
                gameTime,
                isPlayoff: isPlayoff(),
            });
            props.onCreated();
            if (createAnother()) {
                // Keep date and time, clear the team selections for the next game.
                setHomeTeamId("");
                setAwayTeamId("");
                setJustCreated(true);
            } else {
                props.onClose();
            }
        } catch (err) {
            enqueueToast({
                message: err instanceof ApiError ? err.message : "Failed to create game.",
                variant: "error",
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Portal>
            <style>{`
        .agm-overlay {
          position: fixed;
          inset: 0;
          background: rgba(16, 24, 40, 0.48);
          backdrop-filter: blur(2px);
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1rem;
          animation: agmFadeIn 0.2s ease-out;
        }
        @keyframes agmFadeIn { from { opacity: 0; } to { opacity: 1; } }

        .agm-modal {
          background: var(--surface);
          border: 1px solid var(--line);
          border-radius: 20px;
          width: 100%;
          max-width: 460px;
          max-height: 90vh;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-shadow: var(--shadow-lg);
          animation: agmSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        @keyframes agmSlideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }

        .agm-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 1.25rem 1.5rem;
          border-bottom: 1px solid var(--line);
          background: var(--surface);
          flex-shrink: 0;
        }
        .agm-title {
          font-family: 'Inter Tight', 'Inter', sans-serif;
          font-size: 1.25rem;
          font-weight: 600;
          color: var(--ink);
          letter-spacing: -0.01em;
          text-transform: none;
        }
        .agm-close-btn {
          display: flex; align-items: center; justify-content: center;
          width: 36px; height: 36px;
          border-radius: 10px; background: var(--surface-2); border: 1px solid var(--line);
          color: var(--ink-3); cursor: pointer;
          transition: all 0.15s ease;
        }
        .agm-close-btn:hover { background: var(--line); color: var(--ink); }
        .agm-close-btn svg { width: 18px; height: 18px; }

        .agm-body {
          flex: 1; overflow-y: auto; padding: 1.5rem;
          display: flex; flex-direction: column; gap: 1rem;
        }
        .agm-body::-webkit-scrollbar { width: 4px; }
        .agm-body::-webkit-scrollbar-track { background: transparent; }
        .agm-body::-webkit-scrollbar-thumb { background: var(--line-strong); border-radius: 2px; }

        .agm-success-banner {
          display: flex; align-items: center; gap: 0.5rem;
          padding: 0.75rem 1rem;
          border-radius: 8px;
          font-size: 0.85rem;
          background: var(--success-soft); border: 1px solid #abefc6;
          color: var(--success);
        }
        .agm-success-banner svg { width: 15px; height: 15px; flex-shrink: 0; }

        .agm-field { display: flex; flex-direction: column; gap: 0.4rem; }
        .agm-field-row { display: flex; gap: 1rem; }
        .agm-field-row .agm-field { flex: 1; min-width: 0; }
        .agm-label {
          font-size: 0.72rem; font-weight: 500;
          letter-spacing: 0; color: var(--ink-3);
        }
        .agm-select, .agm-input {
          background: var(--surface); border: 1px solid var(--line-strong);
          border-radius: 9px; padding: 0.6rem 0.75rem; font-size: 0.88rem;
          color: var(--ink); outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease;
          font-family: 'DM Sans', system-ui, sans-serif; width: 100%; box-sizing: border-box;
        }
        .agm-select:focus, .agm-input:focus {
          border-color: var(--brand);
          box-shadow: 0 0 0 3px rgba(22, 87, 214, 0.12);
        }
        .agm-select option { background: var(--surface); color: var(--ink); }
        .agm-input::placeholder { color: var(--ink-4); }
        .agm-inline-error { font-size: 0.78rem; color: var(--danger); margin-top: -0.4rem; }

        .agm-checkbox-row {
          display: flex; align-items: center; gap: 0.55rem;
          font-size: 0.85rem; color: var(--ink-2);
          cursor: pointer; user-select: none;
        }
        .agm-checkbox-row input[type="checkbox"] {
          width: 16px; height: 16px; accent-color: var(--brand); cursor: pointer; flex-shrink: 0;
        }
        .agm-playoff-row {
          display: flex; align-items: center; gap: 0.55rem;
          font-size: 0.85rem; color: var(--ink-2);
          cursor: pointer; user-select: none;
        }
        .agm-playoff-row input[type="checkbox"] {
          width: 16px; height: 16px; accent-color: var(--brand); cursor: pointer; flex-shrink: 0;
        }

        .agm-footer {
          display: flex; align-items: center; justify-content: flex-end;
          gap: 0.75rem; padding-top: 0.5rem;
        }
        .agm-cancel-btn {
          padding: 0.6rem 1.1rem; border-radius: 8px;
          background: var(--surface); border: 1px solid var(--line-strong);
          color: var(--ink-2); font-size: 0.85rem; font-weight: 500;
          cursor: pointer; transition: all 0.15s ease;
        }
        .agm-cancel-btn:hover { background: var(--surface-2); color: var(--ink); }
        .agm-save-btn {
          display: flex; align-items: center; gap: 0.4rem;
          padding: 0.6rem 1.25rem; border-radius: 9px;
          background: var(--brand); border: 1px solid var(--brand); color: #fff;
          font-size: 0.85rem; font-weight: 600; cursor: pointer; transition: all 0.15s ease;
        }
        .agm-save-btn:hover:not(:disabled) { background: var(--brand-dark); border-color: var(--brand-dark); }
        .agm-save-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        @media (max-width: 420px) {
          .agm-field-row { flex-direction: column; gap: 0.85rem; }
          .agm-header { padding: 1rem 1.15rem; }
          .agm-body { padding: 1.15rem; }
        }
      `}</style>

            <div
                class="agm-overlay"
                onClick={(e) => e.target === e.currentTarget && props.onClose()}
            >
                <div class="agm-modal">
                    <div class="agm-header">
                        <span class="agm-title">Add Game</span>
                        <button class="agm-close-btn" onClick={props.onClose}>
                            <IconX />
                        </button>
                    </div>

                    <form class="agm-body" onSubmit={handleSubmit}>
                        <Show when={justCreated()}>
                            <div class="agm-success-banner">
                                <IconCheck />
                                Game created — select teams for the next game.
                            </div>
                        </Show>

                        <div class="agm-field">
                            <label class="agm-label">Home Team</label>
                            <select
                                class="agm-select"
                                value={homeTeamId()}
                                onChange={(e) => {
                                    const val = e.currentTarget.value;
                                    setHomeTeamId(val === "" ? "" : parseInt(val, 10));
                                    setJustCreated(false);
                                }}
                            >
                                <option value="">Select team…</option>
                                <For each={props.teams}>
                                    {(team) => <option value={team.id}>{team.name}</option>}
                                </For>
                            </select>
                        </div>

                        <div class="agm-field">
                            <label class="agm-label">Away Team</label>
                            <select
                                class="agm-select"
                                value={awayTeamId()}
                                onChange={(e) => {
                                    const val = e.currentTarget.value;
                                    setAwayTeamId(val === "" ? "" : parseInt(val, 10));
                                    setJustCreated(false);
                                }}
                            >
                                <option value="">Select team…</option>
                                <For each={props.teams}>
                                    {(team) => <option value={team.id}>{team.name}</option>}
                                </For>
                            </select>
                        </div>
                        <Show when={sameTeamSelected()}>
                            <div class="agm-inline-error">
                                Home and away teams must be different.
                            </div>
                        </Show>

                        <div class="agm-field-row">
                            <div class="agm-field">
                                <label class="agm-label">Date</label>
                                <input
                                    type="date"
                                    class="agm-input"
                                    value={date()}
                                    onInput={(e) => setDate(e.currentTarget.value)}
                                />
                            </div>
                            <div class="agm-field">
                                <label class="agm-label">Time</label>
                                <select
                                    class="agm-select"
                                    value={time()}
                                    onChange={(e) => setTime(e.currentTarget.value)}
                                >
                                    <option value="">Select time…</option>
                                    <For each={TIME_SLOTS}>
                                        {(slot) => <option value={slot.value}>{slot.label}</option>}
                                    </For>
                                </select>
                            </div>
                        </div>

                        <label class="agm-playoff-row">
                            <input
                                type="checkbox"
                                checked={isPlayoff()}
                                onChange={(e) => setIsPlayoff(e.currentTarget.checked)}
                            />
                            Playoff game
                        </label>

                        <label class="agm-checkbox-row">
                            <input
                                type="checkbox"
                                checked={createAnother()}
                                onChange={(e) => setCreateAnother(e.currentTarget.checked)}
                            />
                            Create another (keeps date &amp; time, clears teams)
                        </label>

                        <div class="agm-footer">
                            <button
                                type="button"
                                class="agm-cancel-btn"
                                onClick={props.onClose}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                class="agm-save-btn"
                                disabled={!canSubmit()}
                            >
                                {submitting() ? "Creating…" : "Create Game"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </Portal>
    );
}

// ─── Game Management Tab ──────────────────────────────────────────────────────

const PAGE_SIZE = 10;

export default function GameManagementTab(): JSX.Element {
    const auth = useAuth();
    const canAccessAdmin = createMemo(
        () => !auth.isAuthLoading() && auth.isAuthenticated() && auth.isAdmin(),
    );
    const [statusFilter, setStatusFilter] = createSignal<GameStatus | "all">(
        "all",
    );
    const [teamFilter, setTeamFilter] = createSignal<number | "all">("all");
    const [typeFilter, setTypeFilter] = createSignal<"all" | "playoff" | "regular">(
        "all",
    );
    const [dateSort, setDateSort] = createSignal<"desc" | "asc">("desc");
    const [searchQuery, setSearchQuery] = createSignal("");
    const [mobileFiltersOpen, setMobileFiltersOpen] = createSignal(false);
    const [selectedEditGameId, setSelectedEditGameId] = createSignal<number | null>(null);
    const [selectedScoreGameId, setSelectedScoreGameId] = createSignal<number | null>(null);
    const [statsGame, setStatsGame] = createSignal<Game | null>(null);
    const [showAddGameModal, setShowAddGameModal] = createSignal(false);
    const [currentPage, setCurrentPage] = createSignal(1);

    const [games, { refetch: refetchGames }] = createResource(
        () => (canAccessAdmin() ? true : undefined),
        fetchAllGames,
    );
    const [teams] = createResource(
        () => (canAccessAdmin() ? true : undefined),
        fetchTeamsWithPlayers,
    );

    const filteredGames = createMemo(() => {
        const all = games();
        if (!all) return [];
        let result = [...all];
        const sf = statusFilter();
        if (sf !== "all") result = result.filter((g) => g.status === sf);
        const tf = teamFilter();
        if (tf !== "all")
            result = result.filter((g) => g.homeTeamId === tf || g.awayTeamId === tf);
        const tyf = typeFilter();
        if (tyf === "playoff") result = result.filter((g) => g.isPlayoff);
        if (tyf === "regular") result = result.filter((g) => !g.isPlayoff);
        const q = searchQuery().toLowerCase().trim();
        if (q)
            result = result.filter((g) => {
                const home = g.homeTeamName?.toLowerCase() ?? "";
                const away = g.awayTeamName?.toLowerCase() ?? "";
                return home.includes(q) || away.includes(q);
            });
        const sort = dateSort();
        result.sort((a, b) => {
            const diff =
                new Date(b.gameTime).getTime() - new Date(a.gameTime).getTime();
            return sort === "desc" ? diff : -diff;
        });
        return result;
    });

    const totalPages = createMemo(() =>
        Math.max(1, Math.ceil(filteredGames().length / PAGE_SIZE)),
    );
    const paginatedGames = createMemo(() => {
        const start = (currentPage() - 1) * PAGE_SIZE;
        return filteredGames().slice(start, start + PAGE_SIZE);
    });

    // Reset to page 1 whenever filters change
    createEffect(() => {
        statusFilter();
        teamFilter();
        typeFilter();
        dateSort();
        searchQuery();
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
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        width="16"
                        height="16"
                    >
                        <polyline points="15 18 9 12 15 6" />
                    </svg>
                </button>
                <span class="gmt-page-info">
                    Page {currentPage()} of {totalPages()}
                </span>
                <button
                    class="gmt-page-btn"
                    disabled={currentPage() === totalPages()}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages(), p + 1))}
                    aria-label="Next page"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        width="16"
                        height="16"
                    >
                        <polyline points="9 18 15 12 9 6" />
                    </svg>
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
        .gmt-filter-actions { margin-left: auto; justify-content: flex-end; }
        .gmt-mobile-filter-toggle {
          display: none;
          align-items: center;
          justify-content: center;
          width: 100%;
          border-radius: 8px;
          border: 1px solid rgba(255,255,255,0.14);
          background: rgba(255,255,255,0.04);
          color: rgba(255,255,255,0.85);
          font-size: 0.75rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          padding: 0.5rem 0.75rem;
          cursor: pointer;
        }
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
        .gmt-add-game-btn {
          display: flex; align-items: center; gap: 0.4rem;
          padding: 0.4rem 0.85rem; border-radius: 6px;
          background: var(--brand); border: 1px solid var(--brand);
          color: #fff; font-size: 0.75rem; font-weight: 600;
          cursor: pointer; transition: all 0.15s ease; white-space: nowrap;
        }
        .gmt-add-game-btn:hover { background: var(--brand-dark); border-color: var(--brand-dark); }

        .gmt-games-list { display: flex; flex-direction: column; gap: 0.5rem; }
        .gmt-game-card {
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.09);
          border-radius: 12px; padding: 1rem 1.25rem;
          display: flex; align-items: center; gap: 1rem;
          transition: all 0.15s ease; cursor: pointer;
        }
        .gmt-game-card:hover {
          background: rgba(255,255,255,0.06); border-color: rgba(255,255,255,0.12);
          transform: translateX(2px);
        }
        .gmt-game-date { min-width: 90px; text-align: center; }
        .gmt-game-date-day { font-size: 0.7rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: var(--ink-3); }
        .gmt-game-date-num { font-family: 'Inter Tight', sans-serif; font-size: 1.5rem; font-weight: 700; color: var(--ink); line-height: 1.1; }
        .gmt-game-date-month { font-size: 0.75rem; color: var(--ink-3); }
        .gmt-game-date-mobile { display: none; }
        .gmt-game-matchup { flex: 1; display: flex; align-items: center; gap: 0.75rem; }
        .gmt-team { flex: 1; text-align: center; }
        .gmt-team-name { font-size: 0.9rem; font-weight: 600; color: var(--ink); }
        .gmt-team-score { font-family: 'Inter Tight', sans-serif; font-size: 1.75rem; font-weight: 700; color: var(--ink-4); line-height: 1; }
        .gmt-team-score.winner { color: var(--success); }
        .gmt-vs { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: var(--ink-4); }
        .gmt-game-status {
          font-size: 0.68rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: 0.06em; padding: 0.25rem 0.6rem; border-radius: 4px; white-space: nowrap;
        }
        .gmt-game-playoff {
          display: inline-flex; align-items: center; gap: 0.3rem;
          font-size: 0.68rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: 0.06em; padding: 0.25rem 0.6rem; border-radius: 4px;
          white-space: nowrap;
          background: var(--accent-soft); color: #8a4b0f;
          border: 1px solid #fedf89;
        }
        .gmt-game-playoff svg { width: 13px; height: 13px; }
        .gmt-game-actions {
          display: flex; align-items: center; gap: 0.45rem; margin-left: auto;
          flex-wrap: wrap; justify-content: flex-end;
        }
        .gmt-action-btn {
          display: inline-flex; align-items: center; gap: 0.35rem;
          border-radius: 8px; border: 1px solid var(--line-strong);
          background: var(--surface); color: var(--ink-2);
          font-size: 0.74rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase;
          padding: 0.45rem 0.65rem; cursor: pointer;
        }
        .gmt-action-btn svg { width: 14px; height: 14px; }
        .gmt-action-btn:hover { border-color: var(--brand); color: var(--brand); }
        .gmt-empty { text-align: center; padding: 3rem 1rem; color: var(--ink-3); }
        .gmt-loading { display: flex; align-items: center; justify-content: center; padding: 3rem; color: var(--ink-3); gap: 0.75rem; }
        .gmt-spinner {
          width: 24px; height: 24px;
          border: 2px solid var(--brand-soft); border-top-color: var(--brand);
          border-radius: 50%; animation: gmtSpin 0.8s linear infinite;
        }
        @keyframes gmtSpin { to { transform: rotate(360deg); } }

        @media (max-width: 640px) {
          .gmt-mobile-filter-toggle {
            display: inline-flex;
            width: calc(75% - 0.375rem);
          }
          .gmt-filter-actions {
            margin-left: 0;
            width: calc(25% - 0.375rem);
          }
          .gmt-filter-actions .gmt-filter-label { display: none; }
          .gmt-filter-actions > div { width: 100%; }
          .gmt-filter-actions .gmt-add-game-btn {
            width: 100%;
            justify-content: center;
            padding-left: 0.5rem;
            padding-right: 0.5rem;
          }
          .gmt-filter-collapsible { display: none; }
          .gmt-filters.mobile-open .gmt-filter-collapsible { display: flex; width: 100%; }
          .gmt-filters.mobile-open .gmt-search,
          .gmt-filters.mobile-open .gmt-select { width: 100%; min-width: 0; }

          .gmt-game-card { flex-wrap: wrap; gap: 0.6rem; }
          .gmt-game-date {
            min-width: 0;
            width: 100%;
            order: 0;
            text-align: center;
            display: flex;
            align-items: baseline;
            justify-content: center;
            gap: 0.35rem;
          }
          .gmt-game-date-day,
          .gmt-game-date-num,
          .gmt-game-date-month {
            font-family: 'DM Sans', system-ui, sans-serif;
            font-size: 1.2rem;
            line-height: 1.2;
            font-weight: 600;
          }
          .gmt-game-date-day,
          .gmt-game-date-num,
          .gmt-game-date-month { display: none; }
          .gmt-game-date-mobile {
            display: block;
            font-family: 'DM Sans', system-ui, sans-serif;
            font-size: 1.2rem;
            line-height: 1.2;
            font-weight: 600;
            color: var(--ink-2);
          }
          .gmt-game-matchup { min-width: 0; width: 100%; order: 2; }
          .gmt-game-playoff { order: 1; }
          .gmt-game-status { width: 100%; text-align: center; order: 3; }
          .gmt-game-actions {
            width: 100%; margin-left: 0; order: 4; justify-content: stretch;
            gap: 0.5rem;
          }
          .gmt-action-btn { flex: 1; justify-content: center; min-height: 34px; }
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

            <div class={`gmt-filters ${mobileFiltersOpen() ? "mobile-open" : ""}`}>
                <button
                    class="gmt-mobile-filter-toggle"
                    type="button"
                    onClick={() => setMobileFiltersOpen((prev) => !prev)}
                >
                    {mobileFiltersOpen() ? "Hide Filters" : "Show Filters"}
                </button>

                <div class="gmt-filter-group gmt-filter-collapsible">
                    <span class="gmt-filter-label">Status</span>
                    <select
                        class="gmt-select"
                        value={statusFilter()}
                        onChange={(e) =>
                            setStatusFilter(e.currentTarget.value as GameStatus | "all")
                        }
                    >
                        <option value="all">All Games</option>
                        <option value="scheduled">Scheduled</option>
                        <option value="completed">Completed</option>
                    </select>
                </div>
                <div class="gmt-filter-group gmt-filter-collapsible">
                    <span class="gmt-filter-label">Team</span>
                    <select
                        class="gmt-select"
                        value={teamFilter()}
                        onChange={(e) => {
                            const val = e.currentTarget.value;
                            setTeamFilter(val === "all" ? "all" : parseInt(val, 10));
                        }}
                    >
                        <option value="all">All Teams</option>
                        <For each={teams()}>
                            {(team) => <option value={team.id}>{team.name}</option>}
                        </For>
                    </select>
                </div>
                <div class="gmt-filter-group gmt-filter-collapsible">
                    <span class="gmt-filter-label">Type</span>
                    <select
                        class="gmt-select"
                        value={typeFilter()}
                        onChange={(e) =>
                            setTypeFilter(
                                e.currentTarget.value as "all" | "playoff" | "regular",
                            )
                        }
                    >
                        <option value="all">All Types</option>
                        <option value="playoff">Playoff</option>
                        <option value="regular">Regular</option>
                    </select>
                </div>
                <div class="gmt-filter-group gmt-filter-collapsible">
                    <span class="gmt-filter-label">Date Sort</span>
                    <select
                        class="gmt-select"
                        value={dateSort()}
                        onChange={(e) =>
                            setDateSort(e.currentTarget.value as "desc" | "asc")
                        }
                    >
                        <option value="desc">Newest First</option>
                        <option value="asc">Oldest First</option>
                    </select>
                </div>
                <div class="gmt-filter-group gmt-filter-collapsible">
                    <span class="gmt-filter-label">Search</span>
                    <div class="gmt-search-wrapper">
                        <input
                            type="text"
                            class="gmt-search"
                            placeholder="Search teams..."
                            value={searchQuery()}
                            onInput={(e) => setSearchQuery(e.currentTarget.value)}
                        />
                        <span class="gmt-search-icon">
                            <IconSearch />
                        </span>
                    </div>
                </div>
        <div class="gmt-filter-group gmt-filter-actions">
          <span class="gmt-filter-label">&nbsp;</span>
          <div style="display: flex; gap: 0.5rem;">
            <button
              class="gmt-add-game-btn"
              onClick={() => setShowAddGameModal(true)}
                        >
                            <IconPlus />
                            Add Game
                        </button>
                    </div>
                </div>
            </div>

            <Show
                when={!games.loading}
                fallback={
                    <div class="gmt-loading">
                        <div class="gmt-spinner" />
                        Loading games...
                    </div>
                }
            >
                <Show
                    when={filteredGames().length > 0}
                    fallback={
                        <div class="gmt-empty">No games have been scheduled yet.</div>
                    }
                >
                    <PaginationBar />
                    <div class="gmt-games-list">
                        <For each={paginatedGames()}>
              {(game) => {
                const date = new Date(game.gameTime);
                const mobileDate = date.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                });
                const homeWins =
                  game.status === "completed" &&
                  game.homeScore > game.awayScore;
                                const awayWins =
                                    game.status === "completed" &&
                                    game.awayScore > game.homeScore;
                                return (
                                    <div
                                        class="gmt-game-card"
                                        onClick={() => setStatsGame(game)}
                                    >
                    <div class="gmt-game-date">
                      <div class="gmt-game-date-day">
                        {date.toLocaleDateString("en-US", { weekday: "short" })}
                      </div>
                      <div class="gmt-game-date-num">{date.getDate()}</div>
                      <div class="gmt-game-date-month">
                        {date.toLocaleDateString("en-US", {
                          month: "short",
                          year: "numeric",
                        })}
                      </div>
                      <div class="gmt-game-date-mobile">{mobileDate}</div>
                    </div>
                                        <div class="gmt-game-matchup">
                                            <div class="gmt-team">
                                                <div class="gmt-team-name">
                                                    {game.homeTeamName ?? `Team ${game.homeTeamId}`}
                                                </div>
                                                <div
                                                    class={`gmt-team-score ${homeWins ? "winner" : ""}`}
                                                >
                                                    {game.status !== "scheduled" ? game.homeScore : "-"}
                                                </div>
                                            </div>
                                            <div class="gmt-vs">vs</div>
                                            <div class="gmt-team">
                                                <div class="gmt-team-name">
                                                    {game.awayTeamName ?? `Team ${game.awayTeamId}`}
                                                </div>
                                                <div
                                                    class={`gmt-team-score ${awayWins ? "winner" : ""}`}
                                                >
                                                    {game.status !== "scheduled" ? game.awayScore : "-"}
                                                </div>
                                            </div>
                                        </div>
                                        <div
                                            class="gmt-game-status"
                                            style={`background: ${statusColor(game.status)}18; color: ${statusColor(game.status)}; border: 1px solid ${statusColor(game.status)}30;`}
                                        >
                                            {statusLabel(game.status)}
                                        </div>
                                        <Show when={game.isPlayoff}>
                                            <div
                                                class="gmt-game-playoff"
                                                title="Playoff game"
                                            >
                                                <IconTrophy />
                                                Playoff
                                            </div>
                                        </Show>
                                        <div class="gmt-game-actions">
                                            <button
                                                class="gmt-action-btn"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSelectedEditGameId(game.id);
                                                }}
                                            >
                                                <IconPencil />
                                                Edit
                                            </button>
                                            <button
                                                class="gmt-action-btn"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSelectedScoreGameId(game.id);
                                                }}
                                            >
                                                <IconGamepad />
                                                Enter Score
                                            </button>
                                        </div>
                                    </div>
                                );
                            }}
                        </For>
                    </div>
                    <PaginationBar />
                </Show>
            </Show>

            <Show when={statsGame()}>
                <GameStatsModal
                    game={statsGame()!}
                    onClose={() => setStatsGame(null)}
                />
            </Show>

            <Show when={selectedEditGameId() !== null}>
                <EditGameModal
                    gameId={selectedEditGameId()!}
                    onClose={() => setSelectedEditGameId(null)}
                    onSaved={() => {
                        setSelectedEditGameId(null);
                        refetchGames();
                    }}
                    onDeleted={() => {
                        setSelectedEditGameId(null);
                        setSelectedScoreGameId(null);
                        refetchGames();
                    }}
                />
            </Show>

            <Show when={selectedScoreGameId() !== null}>
                <EnterScoreModal
                    gameId={selectedScoreGameId()!}
                    onClose={() => setSelectedScoreGameId(null)}
                    onSaved={() => {
                        setSelectedScoreGameId(null);
                        refetchGames();
                    }}
                />
            </Show>

            <Show when={showAddGameModal()}>
                <AddGameModal
                    teams={teams() ?? []}
                    onClose={() => setShowAddGameModal(false)}
                    onCreated={() => refetchGames()}
                />
            </Show>
        </>
    );
}
