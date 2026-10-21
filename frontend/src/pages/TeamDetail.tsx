import { Component, createResource, createMemo, createSignal, Show, For } from 'solid-js';
import { A, useParams } from '@solidjs/router';
import {
    fetchTeamRoster,
    fetchTeamSchedule,
    fetchTeamStats,
    fetchTeams,
} from '../api/teams';
import { ScheduleList } from '../components/schedule';
import type { Game, Player, PlayerStat, TeamMap } from '../types';
import { LoadingState } from '@/components/ui/Loading';
import EmptyState from '@/components/ui/EmptyState';
import SegmentedControl from '@/components/ui/SegmentedControl';

interface PlayerStats {
    gamesPlayed: number;
    totalPoints: number;
    pointsPerGame: number;
}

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

function calculatePlayerStats(stats: PlayerStat[]): Map<number, PlayerStats> {
    const playerStatsMap = new Map<number, { games: Set<number>; totalPoints: number }>();

    for (const stat of stats) {
        const existing = playerStatsMap.get(stat.userId);
        if (existing) {
            existing.games.add(stat.gameId);
            existing.totalPoints += stat.score;
        } else {
            playerStatsMap.set(stat.userId, {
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
    const [tab, setTab] = createSignal<'roster' | 'schedule'>('roster');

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

    return (
        <div class="page">
            <div class="app-container page-medium">
                <A href="/teams" class="back-link">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M19 12H5M11 18l-6-6 6-6" />
                    </svg>
                    Back to standings
                </A>

                <Show when={isLoading()}>
                    <LoadingState message="Loading team…" />
                </Show>

                <Show when={hasError()}>
                    <div class="alert alert-error" role="alert">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
                        </svg>
                        <span>
                            <strong style="display: block; margin-bottom: 2px;">Unable to load team</strong>
                            An error occurred while fetching team details. Please try again later.
                        </span>
                    </div>
                </Show>

                <Show when={!isLoading() && !hasError() && team()}>
                    <header class="team-hero">
                        <div class="team-monogram" aria-hidden="true">
                            {team()!.name
                                .split(/\s+/)
                                .filter(Boolean)
                                .slice(0, 2)
                                .map((word) => word.charAt(0).toUpperCase())
                                .join('')}
                        </div>
                        <div class="team-hero-main">
                            <div class="eyebrow">Team</div>
                            <h1 class="display-lg" style="margin: 4px 0 0;">{team()!.name}</h1>
                            <p class="muted" style="margin: 4px 0 0; font-size: 14px;">
                                {teamStatsData().wins}–{teamStatsData().losses} record
                            </p>
                        </div>
                    </header>

                    <div class="team-stats">
                        <div class="team-stat">
                            <span>Record</span>
                            <strong>{teamStatsData().wins}–{teamStatsData().losses}</strong>
                        </div>
                        <div class="team-stat">
                            <span>Points / game</span>
                            <strong>{teamStatsData().avgPoints.toFixed(1)}</strong>
                        </div>
                        <div class="team-stat">
                            <span>Opponent PPG</span>
                            <strong>{teamStatsData().avgPointsAgainst.toFixed(1)}</strong>
                        </div>
                    </div>

                    <div class="team-tabs">
                        <SegmentedControl
                            ariaLabel="Team detail view"
                            value={tab()}
                            onChange={setTab}
                            options={[
                                { value: 'roster', label: `Roster (${players().length})` },
                                { value: 'schedule', label: `Schedule (${games().length})` },
                            ]}
                        />
                    </div>

                    <Show when={tab() === 'roster'}>
                        <Show
                            when={players().length > 0}
                            fallback={
                                <EmptyState
                                    title="No players yet"
                                    description="The roster will appear once players are assigned to this team."
                                />
                            }
                        >
                            <div class="card roster-card">
                                <div class="roster-head" aria-hidden="true">
                                    <span>Player</span>
                                    <span class="roster-center">GP</span>
                                    <span class="roster-center">PPG</span>
                                </div>
                                <For each={players()}>
                                    {(player) => {
                                        const stats = () => getPlayerStats(player.id);
                                        return (
                                            <div class="roster-row">
                                                <div class="roster-player">
                                                    <span class="roster-avatar" aria-hidden="true">
                                                        {player.firstName.charAt(0)}
                                                        {player.lastName.charAt(0)}
                                                    </span>
                                                    <span class="roster-name">
                                                        {player.firstName} {player.lastName}
                                                        <Show when={player.jerseyNumber}>
                                                            <span class="roster-jersey">#{player.jerseyNumber}</span>
                                                        </Show>
                                                    </span>
                                                    <span class="roster-mobile-stats">
                                                        {stats().gamesPlayed} GP · {stats().pointsPerGame.toFixed(1)} PPG
                                                    </span>
                                                </div>
                                                <span class="roster-stat">{stats().gamesPlayed}</span>
                                                <span class="roster-stat">{stats().pointsPerGame.toFixed(1)}</span>
                                            </div>
                                        );
                                    }}
                                </For>
                            </div>
                        </Show>
                    </Show>

                    <Show when={tab() === 'schedule'}>
                        <Show
                            when={games().length > 0}
                            fallback={
                                <EmptyState
                                    title="No games scheduled"
                                    description="This team's schedule will appear here once games are posted."
                                />
                            }
                        >
                            <ScheduleList games={games()} highlightTeamId={teamId()} />
                        </Show>
                    </Show>
                </Show>
            </div>

            <style>{`
                .back-link {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    margin-bottom: 20px;
                    color: var(--ink-3);
                    font-size: 13px;
                    font-weight: 500;
                }

                .back-link svg { width: 15px; height: 15px; }
                .back-link:hover { color: var(--ink); }

                .team-hero {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    padding-bottom: 20px;
                    border-bottom: 1px solid var(--line);
                }

                .team-monogram {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    width: 64px;
                    height: 64px;
                    flex-shrink: 0;
                    border-radius: 16px;
                    background: var(--surface);
                    border: 1px solid var(--line);
                    box-shadow: var(--shadow-sm);
                    font-family: 'Inter Tight', sans-serif;
                    font-size: 22px;
                    font-weight: 700;
                    letter-spacing: -0.02em;
                    color: var(--ink);
                }

                @media (min-width: 640px) {
                    .team-monogram { width: 76px; height: 76px; font-size: 26px; border-radius: 18px; }
                }

                .team-hero-main { min-width: 0; }

                .team-stats {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    border: 1px solid var(--line);
                    border-radius: var(--radius-lg);
                    background: var(--surface);
                    margin: 20px 0;
                    overflow: hidden;
                }

                .team-stat {
                    padding: 14px 16px;
                    border-right: 1px solid var(--line);
                }

                .team-stat:last-child { border-right: 0; }

                .team-stat span {
                    display: block;
                    font-size: 10.5px;
                    font-weight: 600;
                    letter-spacing: 0.06em;
                    text-transform: uppercase;
                    color: var(--ink-3);
                }

                .team-stat strong {
                    display: block;
                    margin-top: 4px;
                    font-family: 'Inter Tight', sans-serif;
                    font-size: 21px;
                    font-weight: 600;
                    letter-spacing: -0.02em;
                    color: var(--ink);
                    font-variant-numeric: tabular-nums;
                }

                .team-tabs {
                    margin-bottom: 16px;
                }

                .roster-card { overflow: hidden; }

                .roster-head,
                .roster-row {
                    display: grid;
                    grid-template-columns: minmax(0, 1fr) 48px 56px;
                    align-items: center;
                    gap: 8px;
                    padding: 0 16px;
                }

                @media (min-width: 640px) {
                    .roster-head,
                    .roster-row {
                        grid-template-columns: minmax(0, 1fr) 64px 64px;
                        padding: 0 20px;
                    }
                }

                .roster-head {
                    min-height: 40px;
                    background: var(--surface-2);
                    border-bottom: 1px solid var(--line);
                    font-size: 10.5px;
                    font-weight: 600;
                    letter-spacing: 0.06em;
                    text-transform: uppercase;
                    color: var(--ink-3);
                }

                .roster-center { text-align: center; }

                .roster-row {
                    min-height: 58px;
                    border-bottom: 1px solid var(--line);
                }

                .roster-row:last-child { border-bottom: 0; }

                .roster-player {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    min-width: 0;
                }

                .roster-avatar {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    width: 32px;
                    height: 32px;
                    flex-shrink: 0;
                    border-radius: 999px;
                    background: var(--surface-2);
                    color: var(--ink-2);
                    font-size: 11px;
                    font-weight: 700;
                }

                .roster-name {
                    font-size: 14px;
                    font-weight: 500;
                    color: var(--ink);
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }

                .roster-jersey {
                    margin-left: 6px;
                    color: var(--ink-4);
                    font-size: 12px;
                    font-weight: 500;
                }

                .roster-mobile-stats {
                    display: none;
                    margin-top: 2px;
                    color: var(--ink-3);
                    font-size: 11.5px;
                }

                .roster-stat {
                    text-align: center;
                    font-size: 13px;
                    color: var(--ink-2);
                    font-variant-numeric: tabular-nums;
                }

                @media (max-width: 480px) {
                    .roster-head,
                    .roster-row { grid-template-columns: minmax(0, 1fr); }
                    .roster-head { display: none; }
                    .roster-row .roster-stat { display: none; }
                    .roster-mobile-stats { display: block; }
                }
            `}</style>
        </div>
    );
};

export default TeamDetail;
