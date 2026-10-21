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
import PageHeader from "@/components/ui/PageHeader";
import EmptyState from "@/components/ui/EmptyState";
import SegmentedControl from "@/components/ui/SegmentedControl";
import type { GameStatus } from "../types";
import type { GameSortOrder } from "../utils/schedule";

type StatusFilter = GameStatus | "all";
type TeamFilter = number | "all";

const CalendarIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
);

const Schedule: Component = () => {
    const [gamesData] = createResource(fetchGames);

    const [statusFilter, setStatusFilter] = createSignal<StatusFilter>("all");
    const [teamFilter, setTeamFilter] = createSignal<TeamFilter>("all");
    const [sortOrder, setSortOrder] = createSignal<GameSortOrder>("asc");

    const isLoading = () => gamesData.loading;
    const hasError = () => gamesData.error;
    const errorMessage = () => gamesData.error?.message ?? "Unknown error";

    const games = () => gamesData()?.data ?? [];
    const hasGames = () => games().length > 0;

    const teamOptions = createMemo(() => {
        const names = new Map<number, string>();
        for (const game of games()) {
            if (!names.has(game.homeTeamId)) {
                names.set(game.homeTeamId, game.homeTeamName ?? `Team ${game.homeTeamId}`);
            }
            if (!names.has(game.awayTeamId)) {
                names.set(game.awayTeamId, game.awayTeamName ?? `Team ${game.awayTeamId}`);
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
            if (team !== "all" && game.homeTeamId !== team && game.awayTeamId !== team) {
                return false;
            }
            return true;
        });
    });

    const hasActiveFilters = () =>
        statusFilter() !== "all" || teamFilter() !== "all";

    const clearFilters = () => {
        setStatusFilter("all");
        setTeamFilter("all");
    };

    createEffect(() => {
        const selected = teamFilter();
        if (selected !== "all" && !teamOptions().some((team) => team.id === selected)) {
            setTeamFilter("all");
        }
    });

    return (
        <div class="page">
            <div class="app-container">
                <PageHeader
                    eyebrow="Season schedule"
                    title="Schedule & results"
                    description="Every game, every score. Filters stay on this page so you can find your team fast."
                />

                <Show when={isLoading()}>
                    <LoadingState message="Loading the schedule…" />
                </Show>

                <Show when={!isLoading() && hasError()}>
                    <div class="alert alert-error" role="alert" style="align-items: flex-start;">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
                        </svg>
                        <span>
                            <strong style="display: block; margin-bottom: 2px;">Unable to load schedule</strong>
                            {errorMessage()}
                        </span>
                    </div>
                </Show>

                <Show when={!isLoading() && !hasError() && !hasGames()}>
                    <EmptyState
                        icon={<CalendarIcon />}
                        title="No games scheduled"
                        description="Check back soon for upcoming games and results."
                    />
                </Show>

                <Show when={!isLoading() && !hasError() && hasGames()}>
                    <div class="schedule-toolbar">
                        <div class="schedule-toolbar-row">
                            <SegmentedControl
                                ariaLabel="Filter by game status"
                                value={statusFilter()}
                                onChange={setStatusFilter}
                                options={[
                                    { value: "all", label: "All" },
                                    { value: "scheduled", label: "Scheduled" },
                                    { value: "completed", label: "Completed" },
                                ]}
                            />

                            <Show when={hasActiveFilters()}>
                                <button type="button" class="btn btn-ghost btn-sm" onClick={clearFilters}>
                                    Clear filters
                                </button>
                            </Show>
                        </div>

                        <div class="schedule-toolbar-row schedule-toolbar-selects">
                            <div class="schedule-field">
                                <label class="label" for="sched-team">Team</label>
                                <select
                                    id="sched-team"
                                    class="select"
                                    value={String(teamFilter())}
                                    onChange={(e) => {
                                        const value = e.currentTarget.value;
                                        setTeamFilter(value === "all" ? "all" : parseInt(value, 10));
                                    }}
                                >
                                    <option value="all">All teams</option>
                                    <For each={teamOptions()}>
                                        {(team) => <option value={team.id}>{team.name}</option>}
                                    </For>
                                </select>
                            </div>

                            <div class="schedule-field">
                                <label class="label" for="sched-sort">Date order</label>
                                <select
                                    id="sched-sort"
                                    class="select"
                                    value={sortOrder()}
                                    onChange={(e) => setSortOrder(e.currentTarget.value as GameSortOrder)}
                                >
                                    <option value="asc">Oldest first</option>
                                    <option value="desc">Newest first</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <Show when={hasActiveFilters()}>
                        <p class="muted" style="font-size: 12px; margin: 0 0 10px;">
                            Showing {filteredGames().length} of {games().length}{" "}
                            {games().length === 1 ? "game" : "games"}
                        </p>
                    </Show>

                    <Show
                        when={filteredGames().length > 0}
                        fallback={
                            <EmptyState
                                icon={<CalendarIcon />}
                                title="No matching games"
                                description="No games match the selected filters."
                                action={
                                    <button type="button" class="btn btn-secondary btn-sm" onClick={clearFilters}>
                                        Clear filters
                                    </button>
                                }
                            />
                        }
                    >
                        <ScheduleList games={filteredGames()} sortOrder={sortOrder()} />
                    </Show>
                </Show>
            </div>

            <style>{`
                .schedule-toolbar {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    padding: 14px;
                    margin-bottom: 18px;
                    border: 1px solid var(--line);
                    border-radius: var(--radius-lg);
                    background: var(--surface);
                    box-shadow: var(--shadow-sm);
                }

                .schedule-toolbar-row {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    flex-wrap: wrap;
                }

                .schedule-toolbar-selects {
                    display: grid;
                    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
                    align-items: end;
                }

                .schedule-field {
                    min-width: 0;
                }

                .schedule-field .label {
                    font-size: 11px;
                    text-transform: uppercase;
                    letter-spacing: 0.06em;
                    color: var(--ink-3);
                }

                .schedule-field .select {
                    min-height: 38px;
                    padding-block: 7px;
                    font-size: 13px;
                }

                @media (max-width: 520px) {
                    .schedule-toolbar-selects {
                        grid-template-columns: minmax(0, 1fr);
                    }
                }
            `}</style>
        </div>
    );
};

export default Schedule;
