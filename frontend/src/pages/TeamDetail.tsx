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
import { LoadingState } from '@/components/ui/Loading';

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

    const sectionHeading = (text: string) => (
        <h2
            style="font-family: 'Barlow Condensed', sans-serif; font-size: 1.35rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #ffffff; display: flex; align-items: center; gap: 0.6rem; margin-bottom: 1rem;"
        >
            <span style="display: block; width: 3px; height: 1.2em; background: linear-gradient(180deg, #d4b93f, #b4992f); border-radius: 2px; flex-shrink: 0;" />
            {text}
        </h2>
    );

    return (
        <div class="min-h-screen py-10 md:py-16">
            <div class="container mx-auto px-4 max-w-4xl">

                <Show when={isLoading()}>
                    <LoadingState message="Loading team..." />
                </Show>

                <Show when={hasError()}>
                    <div style="position: relative; background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.25); border-radius: 12px; overflow: hidden; padding: 1.5rem; text-align: center; max-width: 36rem; margin: 0 auto;">
                        <div style="position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, #ef4444, #dc2626);" />
                        <div style="width: 3rem; height: 3rem; margin: 0 auto 1rem; background: rgba(239,68,68,0.12); border-radius: 50%; display: flex; align-items: center; justify-content: center;">
                            <svg style="width: 1.5rem; height: 1.5rem; color: #f87171;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <h2 style="font-size: 1.1rem; font-weight: 600; color: #fca5a5; margin-bottom: 0.4rem;">
                            Unable to Load Team
                        </h2>
                        <p style="color: rgba(252,165,165,0.7); font-size: 0.875rem;">
                            An error occurred while fetching team details. Please try again later.
                        </p>
                    </div>
                </Show>

                <Show when={!isLoading() && !hasError() && team()}>
                    {/* Team Header */}
                    <div style="margin-bottom: 2.5rem; text-align: center;">
                        <div style="display: inline-flex; align-items: center; justify-content: center; width: 5rem; height: 5rem; background: linear-gradient(135deg, #d4b93f, #b4992f); border-radius: 50%; font-family: 'Barlow Condensed', sans-serif; font-size: 2rem; font-weight: 800; color: #0d1b2e; box-shadow: 0 8px 24px rgba(212,185,63,0.3); margin-bottom: 1rem;">
                            {team()!.name.charAt(0).toUpperCase()}
                        </div>
                        <h1
                            style="font-family: 'Barlow Condensed', sans-serif; font-size: clamp(1.75rem, 5vw, 2.5rem); font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; color: #ffffff; margin-bottom: 0.4rem;"
                        >
                            {team()!.name}
                        </h1>
                        <p style="font-size: 1.1rem; font-weight: 600; color: rgba(255,255,255,0.65);">
                            {teamStatsData().wins} - {teamStatsData().losses}
                        </p>
                        <p style="font-size: 0.875rem; color: rgba(255,255,255,0.35); margin-top: 0.2rem;">
                            {teamStatsData().avgPoints.toFixed(1)} PPG &nbsp;|&nbsp; {teamStatsData().avgPointsAgainst.toFixed(1)} Opp PPG
                        </p>
                    </div>

                    {/* Roster Section */}
                    <div style="margin-bottom: 3rem;">
                        {sectionHeading('Roster')}
                        <Show
                            when={players().length > 0}
                            fallback={
                                <div style="position: relative; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); border-radius: 12px; overflow: hidden; padding: 1.5rem; text-align: center; color: rgba(255,255,255,0.35); font-size: 0.875rem;">
                                    <div style="position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, #d4b93f, #b4992f);" />
                                    No players on roster yet.
                                </div>
                            }
                        >
                            <div style="position: relative; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); border-radius: 12px; overflow: hidden;">
                                <div style="position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, #d4b93f, #b4992f);" />
                                {/* Table Header */}
                                <div class="hidden sm:grid sm:grid-cols-4 gap-4 px-5 py-2.5" style="background: rgba(255,255,255,0.04); border-bottom: 1px solid rgba(255,255,255,0.08); margin-top: 2px;">
                                    <div style="font-size: 0.7rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(255,255,255,0.3);">Player</div>
                                    <div style="font-size: 0.7rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(255,255,255,0.3); text-align: center;">GP</div>
                                    <div style="font-size: 0.7rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(255,255,255,0.3); text-align: center;">PPG</div>
                                </div>
                                <ul>
                                    <For each={players()}>
                                        {(player) => {
                                            const stats = () => getPlayerStats(player.id);
                                            return (
                                                <li
                                                    style="padding: 0.85rem 1.25rem; border-bottom: 1px solid rgba(255,255,255,0.06); transition: background 0.15s ease;"
                                                    onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
                                                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                                                >
                                                    <div class="sm:grid sm:grid-cols-4 sm:gap-4 sm:items-center">
                                                        {/* Player Info */}
                                                        <div style="display: flex; align-items: center; gap: 0.75rem;">
                                                            <div style="width: 2.25rem; height: 2.25rem; background: linear-gradient(135deg, #d4b93f, #b4992f); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-family: 'Barlow Condensed', sans-serif; font-size: 0.85rem; font-weight: 800; color: #0d1b2e; flex-shrink: 0;">
                                                                {player.firstName.charAt(0)}{player.lastName.charAt(0)}
                                                            </div>
                                                            <span style="color: rgba(255,255,255,0.85); font-weight: 500; font-size: 0.9rem;">
                                                                {formatPlayerName(player)}
                                                            </span>
                                                        </div>
                                                        {/* Stats - Mobile */}
                                                        <div class="mt-1.5 flex gap-4 text-sm sm:hidden" style="color: rgba(255,255,255,0.4); padding-left: 3rem;">
                                                            <span style="font-weight: 600; color: rgba(255,255,255,0.65);">{stats().gamesPlayed} GP</span>
                                                            <span style="font-weight: 600; color: rgba(255,255,255,0.65);">{stats().pointsPerGame.toFixed(1)} PPG</span>
                                                        </div>
                                                        {/* Stats - Desktop */}
                                                        <div class="hidden sm:block text-center" style="color: rgba(255,255,255,0.6); font-size: 0.9rem;">
                                                            {stats().gamesPlayed}
                                                        </div>
                                                        <div class="hidden sm:block text-center" style="color: rgba(255,255,255,0.6); font-size: 0.9rem;">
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
                        {sectionHeading('Schedule')}
                        <Show
                            when={games().length > 0}
                            fallback={
                                <div style="position: relative; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); border-radius: 12px; overflow: hidden; padding: 1.5rem; text-align: center; color: rgba(255,255,255,0.35); font-size: 0.875rem;">
                                    <div style="position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, #d4b93f, #b4992f);" />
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
