import { Component, createResource, createMemo, Show, For } from 'solid-js';
import { useParams } from '@solidjs/router';
import {
    fetchTeamRoster,
    fetchTeamSchedule,
    fetchTeamStats,
    fetchTeams,
} from '../api/teams';
import { ScheduleList } from '../components/schedule';
import type { Game, Player, PlayerStat, TeamMap } from '../types';

interface PlayerStats {
    gamesPlayed: number;
    totalPoints: number;
    pointsPerGame: number;
}

/**
 * Calculate team record (wins/losses) and average points from schedule data
 */
function calculateTeamStats(games: Game[], teamId: number): {
    wins: number;
    losses: number;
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

        completedGames++;
        const isHome = game.homeTeamId === teamId;
        const teamScore = isHome ? game.homeScore : game.awayScore;
        const opponentScore = isHome ? game.awayScore : game.homeScore;

        totalPoints += teamScore;
        totalPointsAgainst += opponentScore;

        if (teamScore > opponentScore) {
            wins++;
        } else if (teamScore < opponentScore) {
            losses++;
        }
        // Ties don't count as win or loss
    }

    return {
        wins,
        losses,
        avgPoints: completedGames > 0 ? totalPoints / completedGames : 0,
        avgPointsAgainst: completedGames > 0 ? totalPointsAgainst / completedGames : 0,
    };
}

/**
 * Calculate per-player stats from team stats data
 */
function calculatePlayerStats(stats: PlayerStat[]): Map<number, PlayerStats> {
    const playerStatsMap = new Map<number, { games: Set<number>; totalPoints: number }>();

    for (const stat of stats) {
        const existing = playerStatsMap.get(stat.playerId);
        if (existing) {
            existing.games.add(stat.gameId);
            existing.totalPoints += stat.score;
        } else {
            playerStatsMap.set(stat.playerId, {
                games: new Set([stat.gameId]),
                totalPoints: stat.score,
            });
        }
    }

    const result = new Map<number, PlayerStats>();
    for (const [playerId, data] of playerStatsMap) {
        const gamesPlayed = data.games.size;
        result.set(playerId, {
            gamesPlayed,
            totalPoints: data.totalPoints,
            pointsPerGame: gamesPlayed > 0 ? data.totalPoints / gamesPlayed : 0,
        });
    }

    return result;
}

const TeamDetail: Component = () => {
    const params = useParams<{ id: string }>();
    const teamId = () => parseInt(params.id, 10);

    const [roster] = createResource(teamId, fetchTeamRoster);
    const [schedule] = createResource(teamId, fetchTeamSchedule);
    const [teamStats] = createResource(teamId, fetchTeamStats);
    const [allTeams] = createResource(fetchTeams);

    const teamMap = createMemo<TeamMap>(() => {
        const teams = allTeams()?.data ?? [];
        return new Map(teams.map((t) => [t.id, t]));
    });

    const team = () => teamMap().get(teamId());
    const players = () => roster()?.data ?? [];
    const games = () => schedule()?.data ?? [];
    const teamStatsData = () => calculateTeamStats(games(), teamId());
    const playerStatsMap = () => calculatePlayerStats(teamStats()?.data ?? []);

    const getPlayerStats = (playerId: number): PlayerStats => {
        return playerStatsMap().get(playerId) ?? { gamesPlayed: 0, totalPoints: 0, pointsPerGame: 0 };
    };

    const isLoading = () =>
        roster.loading || schedule.loading || teamStats.loading || allTeams.loading;

    const hasError = () =>
        roster.error || schedule.error || teamStats.error || allTeams.error;

    const formatPlayerName = (player: Player) => {
        const jersey = player.jerseyNumber ? ` #${player.jerseyNumber}` : '';
        return `${player.firstName} ${player.lastName}${jersey}`;
    };

    return (
        <div class="min-h-screen bg-gray-50 py-16">
            <div class="container mx-auto px-4">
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
                            Unable to Load Team
                        </h2>
                        <p class="text-red-600">
                            An error occurred while fetching team details. Please try again later.
                        </p>
                    </div>
                </Show>

                <Show when={!isLoading() && !hasError() && team()}>
                    {/* Team Header */}
                    <div class="mb-8 text-center">
                        <h1 class="text-4xl font-bold text-primary mb-2">{team()!.name}</h1>
                        <p class="text-xl text-gray-600">
                            Record: {teamStatsData().wins} - {teamStatsData().losses}
                        </p>
                        <p class="text-lg text-gray-500">
                            {teamStatsData().avgPoints.toFixed(1)} PPG | {teamStatsData().avgPointsAgainst.toFixed(1)} Opp PPG
                        </p>
                    </div>

                    {/* Roster Section */}
                    <div class="mb-12">
                        <h2 class="text-2xl font-bold text-primary mb-4">Roster</h2>
                        <Show
                            when={players().length > 0}
                            fallback={
                                <div class="relative bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden p-6 text-center text-gray-500">
                                    <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary to-secondary" />
                                    No players on roster yet.
                                </div>
                            }
                        >
                            <div class="relative bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                                {/* Accent bar */}
                                <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary to-secondary" />
                                {/* Table Header */}
                                <div class="hidden sm:grid sm:grid-cols-4 gap-4 px-6 py-3 bg-gray-50 border-b border-gray-200 text-sm font-medium text-gray-500 mt-1">
                                    <div>Player</div>
                                    <div class="text-center">GP</div>
                                    <div class="text-center">PPG</div>
                                </div>
                                <ul class="divide-y divide-gray-100">
                                    <For each={players()}>
                                        {(player) => {
                                            const stats = () => getPlayerStats(player.id);
                                            return (
                                                <li class="px-6 py-4 hover:bg-gray-50 transition-colors">
                                                    <div class="sm:grid sm:grid-cols-4 sm:gap-4 sm:items-center">
                                                        {/* Player Info */}
                                                        <div class="flex items-center gap-3">
                                                            <div class="w-10 h-10 bg-gradient-to-br from-primary to-primary-dark rounded-full flex items-center justify-center text-white font-semibold shrink-0">
                                                                {player.firstName.charAt(0)}
                                                                {player.lastName.charAt(0)}
                                                            </div>
                                                            <span class="text-gray-800 font-medium">
                                                                {formatPlayerName(player)}
                                                            </span>
                                                        </div>
                                                        {/* Stats - Mobile */}
                                                        <div class="mt-2 flex gap-4 text-sm text-gray-600 sm:hidden">
                                                            <span class="font-bold">{stats().gamesPlayed} GP</span>
                                                            <span class="font-bold">{stats().pointsPerGame.toFixed(1)} PPG</span>
                                                        </div>
                                                        {/* Stats - Desktop */}
                                                        <div class="hidden sm:block text-center text-gray-700">
                                                            {stats().gamesPlayed}
                                                        </div>
                                                        <div class="hidden sm:block text-center text-gray-700">
                                                            {stats().pointsPerGame.toFixed(1)}
                                                        </div>
                                                    </div>
                                                </li>
                                            );
                                        }}
                                    </For>
                                </ul>
                            </div>
                        </Show>
                    </div>

                    {/* Schedule Section */}
                    <div>
                        <h2 class="text-2xl font-bold text-primary mb-4">Schedule</h2>
                        <Show
                            when={games().length > 0}
                            fallback={
                                <div class="relative bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden p-6 text-center text-gray-500">
                                    <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary to-secondary" />
                                    No games scheduled yet.
                                </div>
                            }
                        >
                            <ScheduleList games={games()} teamMap={teamMap()} />
                        </Show>
                    </div>
                </Show>
            </div>
        </div>
    );
};

export default TeamDetail;
