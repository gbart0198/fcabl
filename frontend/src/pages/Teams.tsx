import { Component, createResource, createMemo, For, Show } from 'solid-js';
import { A } from '@solidjs/router';
import { fetchTeams } from '../api/teams';
import { fetchGames } from '../api/games';
import type { Game, Team, TeamsResponse, GamesResponse } from '../types';
import { LoadingState } from '@/components/ui/Loading';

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

/**
 * Calculate team stats from all games
 */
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

/**
 * Calculate the head-to-head win differential between two teams across
 * all completed games they played against each other. Positive means
 * teamAId won more meetings, negative means teamBId won more.
 */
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

/**
 * Calculate standings with rankings for all teams
 */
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
        // Head-to-head: the team that won their meetings gets the nod,
        // before falling back to points comparisons.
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
        <div class="min-h-screen py-10 md:py-16">
            <div class="container mx-auto px-4">
                <h1
                    style="font-family: 'Barlow Condensed', sans-serif; font-size: clamp(1.75rem, 5vw, 2.75rem); font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #ffffff; text-align: center; margin-bottom: 2rem;"
                >
                    Team Standings
                </h1>

                <Show when={isLoading()}>
                    <LoadingState message="Loading teams..." />
                </Show>

                <Show when={hasError()}>
                    <div style="max-width: 36rem; margin: 0 auto; position: relative; background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.25); border-radius: 12px; overflow: hidden; padding: 1.5rem; text-align: center;">
                        <div style="position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, #ef4444, #dc2626);" />
                        <div style="width: 3rem; height: 3rem; margin: 0 auto 1rem; background: rgba(239,68,68,0.12); border-radius: 50%; display: flex; align-items: center; justify-content: center;">
                            <svg style="width: 1.5rem; height: 1.5rem; color: #f87171;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <h2 style="font-size: 1.1rem; font-weight: 600; color: #fca5a5; margin-bottom: 0.4rem;">
                            Unable to Load Teams
                        </h2>
                        <p style="color: rgba(252,165,165,0.7); font-size: 0.875rem;">
                            {teamsResponse.error?.message || gamesResponse.error?.message || 'An error occurred. Please try again later.'}
                        </p>
                    </div>
                </Show>

                <Show when={!isLoading() && !hasError() && standings().length === 0}>
                    <div style="max-width: 36rem; margin: 0 auto; position: relative; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); border-radius: 12px; overflow: hidden; padding: 2rem; text-align: center;">
                        <div style="position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, #d4b93f, #b4992f);" />
                        <div style="width: 4rem; height: 4rem; margin: 0 auto 1rem; background: linear-gradient(135deg, #d4b93f, #b4992f); border-radius: 50%; display: flex; align-items: center; justify-content: center;">
                            <svg style="width: 2rem; height: 2rem; color: #0d1b2e;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                        </div>
                        <h2 style="font-size: 1.25rem; font-weight: 600; color: rgba(255,255,255,0.85); margin-bottom: 0.5rem;">
                            No Teams Yet
                        </h2>
                        <p style="color: rgba(255,255,255,0.4); font-size: 0.875rem;">
                            Teams will appear here once registration begins. Be the first to register your team!
                        </p>
                    </div>
                </Show>

                <Show when={standings().length > 0}>
                    <style>{`
            .standings-grid {
              display: grid;
              grid-template-columns: 3rem 1fr 5rem 5rem 5rem;
              gap: 0;
              align-items: center;
            }
            .standings-header {
              display: grid;
              grid-template-columns: 3rem 1fr 5rem 5rem 5rem;
              gap: 0;
              padding: 0 1rem 0.5rem;
              align-items: center;
            }
            .standings-col-ppg,
            .standings-col-opp,
            .standings-header-ppg,
            .standings-header-opp,
            .standings-avatar {
              display: flex;
            }
            @media (max-width: 480px) {
              .standings-grid {
                grid-template-columns: 2.5rem 1fr 4.5rem;
              }
              .standings-header {
                grid-template-columns: 2.5rem 1fr 4.5rem;
              }
              .standings-col-ppg,
              .standings-col-opp,
              .standings-header-ppg,
              .standings-header-opp,
              .standings-avatar {
                display: none;
              }
            }
          `}</style>
                    <div style="max-width: 48rem; margin: 0 auto;">
                        {/* Header row */}
                        <div class="standings-header">
                            <span style="font-size: 0.65rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: rgba(255,255,255,0.25);">#</span>
                            <span style="font-size: 0.65rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: rgba(255,255,255,0.25);">Team</span>
                            <span style="font-size: 0.65rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: rgba(255,255,255,0.25); text-align: center;">W-L</span>
                            <span class="standings-header-ppg" style="font-size: 0.65rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: rgba(255,255,255,0.25); text-align: center; justify-content: center;">PPG</span>
                            <span class="standings-header-opp" style="font-size: 0.65rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: rgba(255,255,255,0.25); text-align: center; justify-content: center;">OPP</span>
                        </div>

                        {/* Standings rows */}
                        <div style="display: flex; flex-direction: column; gap: 0.35rem;">
                            <For each={standings()}>
                                {(standing) => {
                                    const isFirst = () => standing.rank === 1;
                                    return (
                                        <A href={`/teams/${standing.team.id}`}>
                                            <div
                                                class="standings-grid"
                                                style={isFirst()
                                                    ? 'position: relative; background: rgba(212,185,63,0.08); border: 1px solid rgba(212,185,63,0.25); border-radius: 10px; padding: 0.85rem 1rem; transition: all 0.2s ease; cursor: pointer;'
                                                    : 'position: relative; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.07); border-radius: 10px; padding: 0.85rem 1rem; transition: all 0.2s ease; cursor: pointer;'}
                                                onMouseEnter={(e) => {
                                                    e.currentTarget.style.background = isFirst() ? 'rgba(212,185,63,0.13)' : 'rgba(255,255,255,0.07)';
                                                    e.currentTarget.style.borderColor = 'rgba(212,185,63,0.3)';
                                                    e.currentTarget.style.transform = 'translateX(3px)';
                                                }}
                                                onMouseLeave={(e) => {
                                                    e.currentTarget.style.background = isFirst() ? 'rgba(212,185,63,0.08)' : 'rgba(255,255,255,0.04)';
                                                    e.currentTarget.style.borderColor = isFirst() ? 'rgba(212,185,63,0.25)' : 'rgba(255,255,255,0.07)';
                                                    e.currentTarget.style.transform = 'translateX(0)';
                                                }}
                                            >
                                                {/* Rank */}
                                                <div style="display: flex; align-items: center; justify-content: center;">
                                                    <span style={isFirst()
                                                        ? 'font-family: Barlow Condensed, sans-serif; font-size: 1.5rem; font-weight: 800; color: #d4b93f; line-height: 1;'
                                                        : standing.rank <= 3
                                                            ? 'font-family: Barlow Condensed, sans-serif; font-size: 1.5rem; font-weight: 800; color: rgba(255,255,255,0.55); line-height: 1;'
                                                            : 'font-family: Barlow Condensed, sans-serif; font-size: 1.5rem; font-weight: 800; color: rgba(255,255,255,0.2); line-height: 1;'
                                                    }>
                                                        {standing.rank}
                                                    </span>
                                                </div>

                                                {/* Team name */}
                                                <div style="min-width: 0; padding-right: 0.75rem; display: flex; align-items: center; gap: 0.6rem;">
                                                    <div class="standings-avatar" style="width: 2rem; height: 2rem; min-width: 2rem; background: linear-gradient(135deg, #d4b93f, #b4992f); border-radius: 6px; align-items: center; justify-content: center; font-family: 'Barlow Condensed', sans-serif; font-size: 0.9rem; font-weight: 800; color: #0d1b2e; flex-shrink: 0;">
                                                        {standing.team.name.charAt(0).toUpperCase()}
                                                    </div>
                                                    <span style="font-family: 'Barlow Condensed', sans-serif; font-size: 1.05rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #ffffff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                                                        {standing.team.name}
                                                    </span>
                                                </div>

                                                {/* W-L */}
                                                <div style="text-align: center;">
                                                    <span style="font-family: 'Barlow Condensed', sans-serif; font-size: 1.15rem; font-weight: 700; color: #ffffff; letter-spacing: 0.02em;">
                                                        {standing.wins}-{standing.losses}
                                                    </span>
                                                </div>

                                                {/* PPG */}
                                                <div class="standings-col-ppg" style="justify-content: center;">
                                                    <span style="font-size: 0.88rem; font-weight: 600; color: rgba(255,255,255,0.6);">
                                                        {standing.avgPoints.toFixed(1)}
                                                    </span>
                                                </div>

                                                {/* OPP */}
                                                <div class="standings-col-opp" style="justify-content: center;">
                                                    <span style="font-size: 0.88rem; font-weight: 600; color: rgba(255,255,255,0.35);">
                                                        {standing.avgPointsAgainst.toFixed(1)}
                                                    </span>
                                                </div>
                                            </div>
                                        </A>
                                    );
                                }}
                            </For>
                        </div>
                    </div>
                </Show>
            </div>
        </div>
    );
};

export default Teams;
