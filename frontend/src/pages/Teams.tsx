import { Component, createResource, createMemo, For, Show } from 'solid-js';
import { A } from '@solidjs/router';
import { fetchTeams } from '../api/teams';
import { fetchGames } from '../api/games';
import type { Game, Team, TeamsResponse, GamesResponse } from '../types';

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

    // Sort by: 1) wins (desc), 2) total points (desc), 3) points against (asc)
    standings.sort((a, b) => {
        if (b.wins !== a.wins) return b.wins - a.wins;
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        return a.totalPointsAgainst - b.totalPointsAgainst;
    });

    // Assign ranks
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
        <div class="min-h-screen bg-gray-50 py-16">
            <div class="container mx-auto px-4">
                <h1 class="text-4xl font-bold text-primary mb-8 text-center">
                    Team Standings
                </h1>

                <Show when={isLoading()}>
                    <div class="flex justify-center items-center py-12">
                        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                    </div>
                </Show>

                <Show when={hasError()}>
                    <div class="max-w-2xl mx-auto relative bg-red-50 rounded-xl overflow-hidden border border-red-200 p-6 text-center">
                        <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-400 to-red-600" />
                        <div class="w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
                            <svg class="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <h2 class="text-xl font-semibold text-red-700 mb-2">
                            Unable to Load Teams
                        </h2>
                        <p class="text-red-600">
                            {teamsResponse.error?.message || gamesResponse.error?.message || 'An error occurred while fetching teams. Please try again later.'}
                        </p>
                    </div>
                </Show>

                <Show when={!isLoading() && !hasError() && standings().length === 0}>
                    <div class="max-w-2xl mx-auto relative bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 p-8 text-center">
                        <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary to-secondary" />
                        <div class="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-primary to-primary-dark rounded-full flex items-center justify-center">
                            <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                        </div>
                        <h2 class="text-2xl font-semibold text-gray-700 mb-4">
                            No Teams Yet
                        </h2>
                        <p class="text-gray-600">
                            Teams will appear here once registration begins. Be the first to register your team!
                        </p>
                    </div>
                </Show>

                <Show when={standings().length > 0}>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <For each={standings()}>
                            {(standing) => (
                                <A href={`/teams/${standing.team.id}`}>
                                    <div class="group relative bg-white rounded-xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 cursor-pointer border border-gray-100">
                                        {/* Accent bar */}
                                        <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary-light to-primary-dark" />
                                        <div class="p-6">
                                            <div class="flex items-center gap-4">
                                                {/* Rank badge */}
                                                <div class="w-16 h-16 bg-gradient-to-br from-primary to-primary-dark rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-lg group-hover:scale-105 transition-transform duration-300 relative">
                                                    {standing.team.name.charAt(0).toUpperCase()}
                                                    <div class="absolute -top-1 -right-1 w-6 h-6 bg-secondary rounded-full flex items-center justify-center text-xs font-bold text-primary-dark shadow">
                                                        {standing.rank}
                                                    </div>
                                                </div>
                                                <div class="flex-1 min-w-0">
                                                    <h3 class="text-xl font-semibold text-primary group-hover:text-primary-light transition-colors truncate">
                                                        {standing.team.name}
                                                    </h3>
                                                    <p class="text-lg font-medium text-gray-700">
                                                        {standing.wins} - {standing.losses}
                                                    </p>
                                                    <div class="flex gap-3 text-sm text-gray-500">
                                                        <span>{standing.avgPoints.toFixed(1)} PPG</span>
                                                        <span>{standing.avgPointsAgainst.toFixed(1)} Opp</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        {/* Bottom hover indicator */}
                                        <div class="absolute bottom-0 left-0 right-0 h-0.5 bg-secondary transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
                                    </div>
                                </A>
                            )}
                        </For>
                    </div>
                </Show>
            </div>
        </div>
    );
};

export default Teams;
