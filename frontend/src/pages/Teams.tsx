import { Component, createResource, createMemo, For, Show } from 'solid-js';
import { A } from '@solidjs/router';
import { fetchTeams } from '../api/teams';
import { fetchGames } from '../api/games';
import type { Game, Team, TeamsResponse, GamesResponse } from '../types';
import { LoadingState } from '@/components/ui/Loading';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';

interface TeamStanding {
    team: Team;
    rank: number;
    wins: number;
    losses: number;
    totalPoints: number;
    totalPointsAgainst: number;
    avgPoints: number;
    avgPointsAgainst: number;
}

function calculateTeamStats(games: Game[], teamId: number): {
    wins: number;
    losses: number;
    totalPoints: number;
    totalPointsAgainst: number;
    avgPoints: number;
    avgPointsAgainst: number;
} {
    let wins = 0;
    let losses = 0;
    let totalPoints = 0;
    let totalPointsAgainst = 0;
    let completedGames = 0;

    for (const game of games) {
        if (game.status !== 'completed') continue;

        const isHome = game.homeTeamId === teamId;
        const isAway = game.awayTeamId === teamId;
        if (!isHome && !isAway) continue;

        completedGames++;
        const teamScore = isHome ? game.homeScore : game.awayScore;
        const opponentScore = isHome ? game.awayScore : game.homeScore;

        totalPoints += teamScore;
        totalPointsAgainst += opponentScore;

        if (teamScore > opponentScore) {
            wins++;
        } else if (teamScore < opponentScore) {
            losses++;
        }
    }

    return {
        wins,
        losses,
        totalPoints,
        totalPointsAgainst,
        avgPoints: completedGames > 0 ? totalPoints / completedGames : 0,
        avgPointsAgainst: completedGames > 0 ? totalPointsAgainst / completedGames : 0,
    };
}

function getHeadToHeadDifferential(games: Game[], teamAId: number, teamBId: number): number {
    let differential = 0;

    for (const game of games) {
        if (game.status !== 'completed') continue;

        const isMatchup = (game.homeTeamId === teamAId && game.awayTeamId === teamBId)
            || (game.homeTeamId === teamBId && game.awayTeamId === teamAId);
        if (!isMatchup) continue;

        const aScore = game.homeTeamId === teamAId ? game.homeScore : game.awayScore;
        const bScore = game.homeTeamId === teamAId ? game.awayScore : game.homeScore;

        if (aScore > bScore) differential++;
        else if (aScore < bScore) differential--;
    }

    return differential;
}

function calculateStandings(teams: Team[], games: Game[]): TeamStanding[] {
    const standings = teams.map((team) => {
        const stats = calculateTeamStats(games, team.id);
        return {
            team,
            rank: 0,
            ...stats,
        };
    });

    standings.sort((a, b) => {
        if (b.wins !== a.wins) return b.wins - a.wins;
        const headToHead = getHeadToHeadDifferential(games, a.team.id, b.team.id);
        if (headToHead !== 0) return -headToHead;
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        return a.totalPointsAgainst - b.totalPointsAgainst;
    });

    standings.forEach((standing, index) => {
        standing.rank = index + 1;
    });

    return standings;
}

const Teams: Component = () => {
    const [teamsResponse] = createResource<TeamsResponse>(fetchTeams);
    const [gamesResponse] = createResource<GamesResponse>(fetchGames);

    const teams = () => teamsResponse()?.data ?? [];
    const games = () => gamesResponse()?.data ?? [];

    const standings = createMemo(() => calculateStandings(teams(), games()));

    const isLoading = () => teamsResponse.loading || gamesResponse.loading;
    const hasError = () => teamsResponse.error || gamesResponse.error;

    return (
        <div class="page">
            <div class="app-container">
                <PageHeader
                    title="Final Standings"
                    description="The season is complete — records below are final and calculated from completed games. Tap a team to see its roster and schedule."
                />

                <Show when={isLoading()}>
                    <LoadingState message="Loading standings…" />
                </Show>

                <Show when={hasError()}>
                    <div class="alert alert-error" role="alert">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
                        </svg>
                        <span>
                            <strong style="display: block; margin-bottom: 2px;">Unable to load standings</strong>
                            {teamsResponse.error?.message ||
                                gamesResponse.error?.message ||
                                'An error occurred. Please try again later.'}
                        </span>
                    </div>
                </Show>

                <Show when={!isLoading() && !hasError() && standings().length === 0}>
                    <EmptyState
                        icon={
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                                <circle cx="9" cy="7" r="4" />
                                <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                            </svg>
                        }
                        title="No teams yet"
                        description="Teams will appear here once registration begins."
                    />
                </Show>

                <Show when={!isLoading() && !hasError() && standings().length > 0}>
                    <div class="final-banner card">
                        <div class="final-banner-champs">
                            <span class="final-banner-trophy" aria-hidden="true">🏆</span>
                            <div>
                                <div class="final-banner-label">Champions</div>
                                <div class="final-banner-team">{standings()[0]?.team.name}</div>
                            </div>
                        </div>
                        <Show when={standings().length > 1}>
                            <div class="final-banner-runnerup">
                                <span class="final-banner-trophy" aria-hidden="true">🥈</span>
                                <div>
                                    <div class="final-banner-label">Runner-up</div>
                                    <div class="final-banner-team">{standings()[1]?.team.name}</div>
                                </div>
                            </div>
                        </Show>
                    </div>
                    <div class="standings-card card">
                        <div class="standings-row standings-head" aria-hidden="true">
                            <span>#</span>
                            <span>Team</span>
                            <span class="standings-center">W–L</span>
                            <span class="standings-ppg standings-center">PPG</span>
                            <span class="standings-opp standings-center">OPP</span>
                        </div>

                        <For each={standings()}>
                            {(standing) => (
                                <A
                                    href={`/teams/${standing.team.id}`}
                                    class="standings-row standings-link"
                                    aria-label={`View ${standing.team.name}`}
                                >
                                    <span class={`standings-rank${standing.rank === 1 ? ' first' : ''}`}>
                                        {standing.rank}
                                    </span>

                                    <span class="standings-team">
                                        <span class="standings-name">{standing.team.name}</span>
                                    </span>

                                    <span class="standings-record">
                                        {standing.wins}–{standing.losses}
                                    </span>

                                    <span class="standings-ppg standings-stat">
                                        {standing.avgPoints.toFixed(1)}
                                    </span>

                                    <span class="standings-opp standings-stat standings-stat-muted">
                                        {standing.avgPointsAgainst.toFixed(1)}
                                    </span>
                                </A>
                            )}
                        </For>
                    </div>
                    <p class="muted" style="margin: 10px 2px 0; font-size: 12px;">
                        PPG = points per game · OPP = opponent points per game
                    </p>
                </Show>
            </div>

            <style>{`
                .final-banner {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 16px 32px;
                    padding: 16px 20px;
                    margin-bottom: 16px;
                    background: linear-gradient(135deg, rgba(232, 150, 46, 0.12), transparent 60%), var(--surface);
                    border: 1px solid rgba(232, 150, 46, 0.35);
                }

                .final-banner-champs,
                .final-banner-runnerup {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                .final-banner-trophy {
                    font-size: 28px;
                    line-height: 1;
                }

                .final-banner-label {
                    font-size: 10.5px;
                    font-weight: 600;
                    letter-spacing: 0.07em;
                    text-transform: uppercase;
                    color: var(--ink-3);
                }

                .final-banner-team {
                    font-size: 17px;
                    font-weight: 700;
                    color: var(--ink);
                }

                .standings-card {
                    overflow: hidden;
                }

                .standings-row {
                    display: grid;
                    grid-template-columns: 40px minmax(0, 1fr) 70px;
                    align-items: center;
                    gap: 8px;
                    padding: 0 16px;
                }

                @media (min-width: 640px) {
                    .standings-row {
                        grid-template-columns: 48px minmax(0, 1fr) 80px 70px 70px;
                        padding: 0 20px;
                    }
                }

                .standings-head {
                    min-height: 42px;
                    background: var(--surface-2);
                    border-bottom: 1px solid var(--line);
                    font-size: 10.5px;
                    font-weight: 600;
                    letter-spacing: 0.07em;
                    text-transform: uppercase;
                    color: var(--ink-3);
                }

                .standings-link {
                    min-height: 62px;
                    border-bottom: 1px solid var(--line);
                    transition: background 150ms ease;
                }

                .standings-link:last-child {
                    border-bottom: 0;
                }

                .standings-link:hover {
                    background: var(--surface-2);
                }

                .standings-center { text-align: center; }

                .standings-ppg,
                .standings-opp {
                    display: none;
                    text-align: center;
                }

                @media (min-width: 640px) {
                    .standings-ppg,
                    .standings-opp { display: block; }
                }

                .standings-rank {
                    font-family: 'Inter Tight', sans-serif;
                    font-size: 15px;
                    font-weight: 600;
                    color: var(--ink-3);
                    font-variant-numeric: tabular-nums;
                }

                .standings-rank.first {
                    color: var(--brand);
                }

                .standings-team {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    min-width: 0;
                }

                .standings-name {
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                    font-size: 14.5px;
                    font-weight: 600;
                    color: var(--ink);
                }

                .standings-record {
                    text-align: center;
                    font-size: 14px;
                    font-weight: 600;
                    color: var(--ink);
                    font-variant-numeric: tabular-nums;
                }

                .standings-stat {
                    font-size: 13px;
                    color: var(--ink-2);
                    font-variant-numeric: tabular-nums;
                }

                .standings-stat-muted {
                    color: var(--ink-3);
                }
            `}</style>
        </div>
    );
};

export default Teams;
