import type { Game, Team } from '../types';

/** Record and scoring stats for a team across its completed games. */
export interface TeamStats {
  wins: number;
  losses: number;
  totalPoints: number;
  totalPointsAgainst: number;
  avgPoints: number;
  avgPointsAgainst: number;
}

/** A team's stats plus its position in the standings table. */
export interface TeamStanding extends TeamStats {
  team: Team;
  rank: number;
}

/**
 * Aggregates a team's record and scoring averages from completed games.
 *
 * Games the team did not play in, and games that are not completed, are
 * ignored. Ties count toward the scoring averages but are neither wins nor
 * losses, matching how the league records standings.
 */
export function calculateTeamStats(games: Game[], teamId: number): TeamStats {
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
 * Net head-to-head result between two teams: +1 for each win by `teamAId`,
 * -1 for each win by `teamBId`. Incomplete games are ignored.
 */
export function getHeadToHeadDifferential(
  games: Game[],
  teamAId: number,
  teamBId: number
): number {
  let differential = 0;

  for (const game of games) {
    if (game.status !== 'completed') continue;

    const isMatchup =
      (game.homeTeamId === teamAId && game.awayTeamId === teamBId) ||
      (game.homeTeamId === teamBId && game.awayTeamId === teamAId);
    if (!isMatchup) continue;

    const aScore = game.homeTeamId === teamAId ? game.homeScore : game.awayScore;
    const bScore = game.homeTeamId === teamAId ? game.awayScore : game.homeScore;

    if (aScore > bScore) differential++;
    else if (aScore < bScore) differential--;
  }

  return differential;
}

/**
 * Ranks teams by record, then head-to-head, then total points scored, then
 * fewest points allowed. Ranks are 1-based and dense across all teams.
 */
export function calculateStandings(teams: Team[], games: Game[]): TeamStanding[] {
  const standings: TeamStanding[] = teams.map((team) => ({
    team,
    rank: 0,
    ...calculateTeamStats(games, team.id),
  }));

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
