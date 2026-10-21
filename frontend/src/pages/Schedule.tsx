import {
    Component,
    For,
    Show,
    createEffect,
    createMemo,
    createResource,
    createSignal,
} from "solid-js";
import { fetchGames } from "../api/games";
import { ScheduleList } from "../components/schedule";
import { LoadingState } from "@/components/ui/Loading";
import type { GameStatus } from "../types";
import type { GameSortOrder } from "../utils/schedule";

type StatusFilter = GameStatus | "all";
type TeamFilter = number | "all";

const ErrorState: Component<{ message: string }> = (props) => (
    <div style="position: relative; background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.25); border-radius: 12px; overflow: hidden; padding: 1.5rem; text-align: center;">
        <div style="position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, #ef4444, #dc2626);" />
        <div style="width: 3rem; height: 3rem; margin: 0 auto 1rem; background: rgba(239,68,68,0.12); border-radius: 50%; display: flex; align-items: center; justify-content: center;">
            <svg style="width: 1.5rem; height: 1.5rem; color: #f87171;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
        </div>
        <h2 style="font-size: 1.1rem; font-weight: 600; color: #fca5a5; margin-bottom: 0.4rem;">
            Unable to load schedule
        </h2>
        <p style="color: rgba(252,165,165,0.7); font-size: 0.875rem;">{props.message}</p>
    </div>
);

const EmptyState: Component = () => (
    <div style="position: relative; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); border-radius: 12px; overflow: hidden; padding: 2rem; text-align: center;">
        <div style="width: 4rem; height: 4rem; margin: 0 auto 1rem; background: linear-gradient(135deg, #d4b93f, #b4992f); border-radius: 50%; display: flex; align-items: center; justify-content: center;">
            <svg style="width: 2rem; height: 2rem; color: #0d1b2e;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
        </div>
        <h2 style="font-size: 1.25rem; font-weight: 600; color: rgba(255,255,255,0.85); margin-bottom: 0.5rem;">
            No Games Scheduled
        </h2>
        <p style="color: rgba(255,255,255,0.4); font-size: 0.875rem;">Check back soon for upcoming games and results.</p>
    </div>
);

const NoMatchesState: Component<{ onClear: () => void }> = (props) => (
    <div style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); border-radius: 12px; padding: 2rem; text-align: center;">
        <div style="width: 3.5rem; height: 3.5rem; margin: 0 auto 1rem; background: rgba(212,185,63,0.12); border-radius: 50%; display: flex; align-items: center; justify-content: center;">
            <svg style="width: 1.6rem; height: 1.6rem; color: #d4b93f;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
        </div>
        <h2 style="font-size: 1.1rem; font-weight: 600; color: rgba(255,255,255,0.85); margin-bottom: 0.4rem;">
            No Matching Games
        </h2>
        <p style="color: rgba(255,255,255,0.4); font-size: 0.875rem; margin-bottom: 1rem;">
            No games match the selected filters.
        </p>
        <button class="sched-clear-btn" type="button" onClick={props.onClear}>
            Clear Filters
        </button>
    </div>
);

const Schedule: Component = () => {
    const [gamesData] = createResource(fetchGames);

    const [statusFilter, setStatusFilter] = createSignal<StatusFilter>("all");
    const [teamFilter, setTeamFilter] = createSignal<TeamFilter>("all");
    const [sortOrder, setSortOrder] = createSignal<GameSortOrder>("asc");
    const [mobileFiltersOpen, setMobileFiltersOpen] = createSignal(false);

    const isLoading = () => gamesData.loading;
    const hasError = () => gamesData.error;
    const errorMessage = () =>
        gamesData.error?.message ?? "Unknown error";

    const games = () => gamesData()?.data ?? [];
    const hasGames = () => games().length > 0;

    // Team options come from the embedded team names on the already-fetched
    // games, so the filter adds no extra request. A team only appears once it
    // has at least one game, which is all that is useful to filter by anyway.
    const teamOptions = createMemo(() => {
        const names = new Map<number, string>();
        for (const game of games()) {
            if (!names.has(game.homeTeamId)) {
                names.set(
                    game.homeTeamId,
                    game.homeTeamName ?? `Team ${game.homeTeamId}`,
                );
            }
            if (!names.has(game.awayTeamId)) {
                names.set(
                    game.awayTeamId,
                    game.awayTeamName ?? `Team ${game.awayTeamId}`,
                );
            }
        }
        return [...names.entries()]
            .map(([id, name]) => ({ id, name }))
            .sort((a, b) => a.name.localeCompare(b.name));
    });

    const filteredGames = createMemo(() => {
        const status = statusFilter();
        const team = teamFilter();
        return games().filter((game) => {
            if (status !== "all" && game.status !== status) return false;
            if (
                team !== "all" &&
                game.homeTeamId !== team &&
                game.awayTeamId !== team
            ) {
                return false;
            }
            return true;
        });
    });

    const hasActiveFilters = () =>
        statusFilter() !== "all" || teamFilter() !== "all";

    const activeFilterCount = () =>
        (statusFilter() !== "all" ? 1 : 0) + (teamFilter() !== "all" ? 1 : 0);

    const clearFilters = () => {
        setStatusFilter("all");
        setTeamFilter("all");
    };

    // If the selected team disappears after a refetch, fall back to all teams.
    createEffect(() => {
        const selected = teamFilter();
        if (
            selected !== "all" &&
            !teamOptions().some((team) => team.id === selected)
        ) {
            setTeamFilter("all");
        }
    });

    return (
        <div class="min-h-screen py-10 sm:py-16">
            <h1
                style="font-family: 'Barlow Condensed', sans-serif; font-size: clamp(1.75rem, 5vw, 2.75rem); font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #ffffff; text-align: center; margin-bottom: 2rem;"
            >
                Schedule &amp; Results
            </h1>
            <div class="container mx-auto px-4 max-w-3xl">
                <Show when={isLoading()}>
                    <LoadingState message="Loading schedule..." />
                </Show>

                <Show when={!isLoading() && hasError()}>
                    <ErrorState message={errorMessage()} />
                </Show>

                <Show when={!isLoading() && !hasError() && !hasGames()}>
                    <EmptyState />
                </Show>

                <Show when={!isLoading() && !hasError() && hasGames()}>
                    <div
                        class={`sched-filters ${mobileFiltersOpen() ? "mobile-open" : ""}`}
                    >
                        <button
                            class={`sched-mobile-filter-toggle ${hasActiveFilters() ? "active" : ""}`}
                            type="button"
                            aria-expanded={mobileFiltersOpen()}
                            onClick={() => setMobileFiltersOpen((prev) => !prev)}
                        >
                            <svg
                                class="sched-filter-icon"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                            >
                                <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    stroke-width="2"
                                    d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                                />
                            </svg>
                            <span>Filters</span>
                            <Show when={activeFilterCount() > 0}>
                                <span class="sched-filter-count">
                                    {activeFilterCount()}
                                </span>
                            </Show>
                            <svg
                                class={`sched-filter-chevron ${mobileFiltersOpen() ? "open" : ""}`}
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                            >
                                <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    stroke-width="2.5"
                                    d="M19 9l-7 7-7-7"
                                />
                            </svg>
                        </button>

                        <div class="sched-filter-group sched-filter-collapsible sched-status-group">
                            <label class="sched-filter-label" for="sched-status">
                                Status
                            </label>
                            <select
                                id="sched-status"
                                class="sched-select"
                                value={statusFilter()}
                                onChange={(e) =>
                                    setStatusFilter(
                                        e.currentTarget.value as StatusFilter,
                                    )
                                }
                            >
                                <option value="all">All Games</option>
                                <option value="scheduled">Scheduled</option>
                                <option value="completed">Completed</option>
                            </select>
                        </div>

                        <div class="sched-filter-group sched-filter-collapsible sched-team-group">
                            <label class="sched-filter-label" for="sched-team">
                                Team
                            </label>
                            <select
                                id="sched-team"
                                class="sched-select"
                                value={String(teamFilter())}
                                onChange={(e) => {
                                    const value = e.currentTarget.value;
                                    setTeamFilter(
                                        value === "all"
                                            ? "all"
                                            : parseInt(value, 10),
                                    );
                                }}
                            >
                                <option value="all">All Teams</option>
                                <For each={teamOptions()}>
                                    {(team) => (
                                        <option value={team.id}>{team.name}</option>
                                    )}
                                </For>
                            </select>
                        </div>

                        <div class="sched-filter-group sched-sort-group">
                            <label class="sched-filter-label" for="sched-sort">
                                Date Sort
                            </label>
                            <select
                                id="sched-sort"
                                class="sched-select"
                                value={sortOrder()}
                                onChange={(e) =>
                                    setSortOrder(
                                        e.currentTarget.value as GameSortOrder,
                                    )
                                }
                            >
                                <option value="asc">Oldest First</option>
                                <option value="desc">Newest First</option>
                            </select>
                        </div>
                    </div>

                    <Show when={hasActiveFilters()}>
                        <p class="sched-result-count">
                            Showing {filteredGames().length} of {games().length}{" "}
                            {games().length === 1 ? "game" : "games"}
                        </p>
                    </Show>

                    <Show
                        when={filteredGames().length > 0}
                        fallback={<NoMatchesState onClear={clearFilters} />}
                    >
                        <ScheduleList
                            games={filteredGames()}
                            sortOrder={sortOrder()}
                        />
                    </Show>
                </Show>
            </div>

            <style>{`
        .sched-filters {
          display: flex; flex-wrap: wrap; gap: 0.75rem;
          margin-bottom: 1.25rem; align-items: flex-end;
        }
        .sched-filter-group {
          display: flex; flex-direction: column; gap: 0.35rem;
          flex: 1 1 140px; min-width: 0;
        }
        .sched-filter-label {
          font-family: 'DM Sans', system-ui, sans-serif;
          font-size: 0.7rem; font-weight: 600; text-transform: uppercase;
          letter-spacing: 0.08em; color: rgba(255,255,255,0.4);
        }
        .sched-select {
          width: 100%; min-width: 0;
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
          border-radius: 8px; padding: 0.5rem 0.75rem; font-size: 0.85rem;
          color: #ffffff; outline: none; cursor: pointer;
          font-family: 'DM Sans', system-ui, sans-serif;
          transition: border-color 0.15s ease;
        }
        .sched-select:focus { border-color: rgba(212,185,63,0.5); }
        .sched-select option { background: #0f2133; color: #ffffff; }
        .sched-mobile-filter-toggle {
          display: none; align-items: center; gap: 0.4rem;
          padding: 0.5rem 0.85rem; border-radius: 8px;
          border: 1px solid rgba(255,255,255,0.14);
          background: rgba(255,255,255,0.04); color: rgba(255,255,255,0.8);
          font-size: 0.78rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: 0.06em; cursor: pointer; white-space: nowrap;
          font-family: 'DM Sans', system-ui, sans-serif;
          transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }
        .sched-mobile-filter-toggle:hover { background: rgba(255,255,255,0.08); }
        .sched-mobile-filter-toggle.active {
          border-color: rgba(212,185,63,0.45);
          background: rgba(212,185,63,0.1);
          color: #d4b93f;
        }
        .sched-filter-icon { width: 14px; height: 14px; flex-shrink: 0; }
        .sched-filter-chevron {
          width: 12px; height: 12px; flex-shrink: 0;
          transition: transform 0.2s ease;
        }
        .sched-filter-chevron.open { transform: rotate(180deg); }
        .sched-filter-count {
          display: inline-flex; align-items: center; justify-content: center;
          min-width: 16px; height: 16px; padding: 0 4px; border-radius: 8px;
          background: rgba(212,185,63,0.18); color: #d4b93f;
          font-size: 0.65rem; font-weight: 700; line-height: 1;
        }
        .sched-result-count {
          font-family: 'DM Sans', system-ui, sans-serif;
          font-size: 0.75rem; color: rgba(255,255,255,0.4);
          margin: 0 0 0.75rem;
        }
        .sched-clear-btn {
          display: inline-flex; align-items: center; justify-content: center;
          padding: 0.5rem 1.1rem; border-radius: 8px;
          background: rgba(212,185,63,0.12); border: 1px solid rgba(212,185,63,0.35);
          color: #d4b93f; font-size: 0.75rem; font-weight: 700;
          letter-spacing: 0.05em; text-transform: uppercase; cursor: pointer;
          font-family: 'DM Sans', system-ui, sans-serif;
          transition: background 0.15s ease, border-color 0.15s ease;
        }
        .sched-clear-btn:hover {
          background: rgba(212,185,63,0.2); border-color: rgba(212,185,63,0.55);
        }

        @media (max-width: 640px) {
          .sched-filters { gap: 0.6rem; }
          .sched-mobile-filter-toggle {
            display: inline-flex; order: 1; flex: 0 0 auto;
          }
          .sched-sort-group { order: 2; flex: 1 1 0; }
          .sched-status-group { order: 3; flex: 1 1 100%; }
          .sched-team-group { order: 4; flex: 1 1 100%; }
          .sched-filter-collapsible { display: none; }
          .sched-filters.mobile-open .sched-filter-collapsible { display: flex; }
        }
      `}</style>
        </div>
    );
};

export default Schedule;
