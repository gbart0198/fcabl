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

  standings.sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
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
          <div style="display: flex; justify-content: center; align-items: center; padding: 3rem 0;">
            <div style="width: 3rem; height: 3rem; border-radius: 50%; border: 3px solid rgba(212,185,63,0.2); border-top-color: #d4b93f; animation: spin 0.8s linear infinite;" />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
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
          <div class="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl mx-auto">
            <For each={standings()}>
              {(standing) => (
                <A href={`/teams/${standing.team.id}`}>
                  <div
                    style="position: relative; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); border-radius: 14px; overflow: hidden; transition: all 0.25s ease; cursor: pointer;"
                    class="group"
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.07)';
                      e.currentTarget.style.borderColor = 'rgba(212,185,63,0.25)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 8px 30px rgba(0,0,0,0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.09)';
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    {/* Gold accent bar */}
                    <div style="position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, #d4b93f, #b4992f);" />
                    <div style="padding: 1.25rem 1.25rem 1.25rem;">
                      <div style="display: flex; align-items: center; gap: 1rem;">
                        {/* Avatar + rank badge */}
                        <div style="position: relative; flex-shrink: 0;">
                          <div
                            style="width: 3.5rem; height: 3.5rem; background: linear-gradient(135deg, #d4b93f, #b4992f); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-family: 'Barlow Condensed', sans-serif; font-size: 1.3rem; font-weight: 800; color: #0d1b2e; transition: transform 0.25s ease; box-shadow: 0 4px 12px rgba(212,185,63,0.3);"
                            class="group-hover:scale-105"
                          >
                            {standing.team.name.charAt(0).toUpperCase()}
                          </div>
                          <div style="position: absolute; top: -4px; right: -4px; width: 1.35rem; height: 1.35rem; background: #0d1b2e; border: 2px solid #d4b93f; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 0.65rem; font-weight: 800; color: #d4b93f; font-family: 'Barlow Condensed', sans-serif;">
                            {standing.rank}
                          </div>
                        </div>
                        {/* Info */}
                        <div style="flex: 1; min-width: 0;">
                          <h3
                            style="font-family: 'Barlow Condensed', sans-serif; font-size: 1.15rem; font-weight: 700; letter-spacing: 0.03em; text-transform: uppercase; color: #ffffff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; transition: color 0.2s ease;"
                            class="group-hover:text-secondary"
                          >
                            {standing.team.name}
                          </h3>
                          <p style="font-size: 1rem; font-weight: 600; color: rgba(255,255,255,0.75); line-height: 1.3;">
                            {standing.wins} - {standing.losses}
                          </p>
                          <div style="display: flex; gap: 0.75rem; font-size: 0.78rem; color: rgba(255,255,255,0.35); margin-top: 0.1rem;">
                            <span>{standing.avgPoints.toFixed(1)} PPG</span>
                            <span>{standing.avgPointsAgainst.toFixed(1)} Opp</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    {/* Gold bottom slide indicator */}
                    <div style="position: absolute; bottom: 0; left: 0; right: 0; height: 1px; background: #d4b93f; transform: scaleX(0); transform-origin: left; transition: transform 0.3s ease;" class="group-hover:scale-x-100" />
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
