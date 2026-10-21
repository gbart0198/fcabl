import type { Game, Team, TeamMap } from '../types';

/** Chronological direction: `asc` = oldest → newest, `desc` = newest → oldest. */
export type GameSortOrder = 'asc' | 'desc';

const sortDirection = (order: GameSortOrder): number => (order === 'desc' ? -1 : 1);

/**
 * Converts a game's UTC timestamp into a local YYYY-MM-DD date key.
 * Games are grouped by the calendar day they fall on in the viewer's
 * local timezone, not the UTC day of the raw timestamp. This matters
 * because a game at, say, 8pm Eastern is already past midnight UTC and
 * would otherwise be misfiled into the following UTC day.
 */
export function getLocalDateKey(gameTime: string): string {
  const date = new Date(gameTime);
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Groups games by their local date (YYYY-MM-DD format)
 * Returns a Map with date strings as keys and arrays of games as values
 */
export function groupGamesByDate(games: Game[]): Map<string, Game[]> {
  const grouped = new Map<string, Game[]>();

  for (const game of games) {
    const dateKey = getLocalDateKey(game.gameTime);
    const existing = grouped.get(dateKey) ?? [];
    existing.push(game);
    grouped.set(dateKey, existing);
  }

  return grouped;
}

/**
 * Sorts games chronologically. Defaults to oldest to newest.
 */
export function sortGamesChronologically(
  games: Game[],
  order: GameSortOrder = 'asc'
): Game[] {
  const direction = sortDirection(order);
  return [...games].sort(
    (a, b) =>
      direction * (new Date(a.gameTime).getTime() - new Date(b.gameTime).getTime())
  );
}

/**
 * Sorts games within a day by time. Defaults to earliest to latest.
 */
export function sortGamesByTime(
  games: Game[],
  order: GameSortOrder = 'asc'
): Game[] {
  const direction = sortDirection(order);
  return [...games].sort(
    (a, b) =>
      direction * (new Date(a.gameTime).getTime() - new Date(b.gameTime).getTime())
  );
}

/**
 * Formats a date string for display (e.g., "Saturday, February 10, 2024")
 */
export function formatGameDate(dateString: string): string {
  const date = new Date(dateString + 'T00:00:00');
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Formats a game time for display (e.g., "2:00 PM")
 */
export function formatGameTime(gameTime: string): string {
  const date = new Date(gameTime);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Determines the winner of a completed game
 * Returns 'home', 'away', 'tie', or null (if game not completed)
 */
export function getWinner(game: Game): 'home' | 'away' | 'tie' | null {
  if (game.status !== 'completed') {
    return null;
  }

  if (game.homeScore > game.awayScore) {
    return 'home';
  } else if (game.awayScore > game.homeScore) {
    return 'away';
  } else {
    return 'tie';
  }
}

/**
 * Creates a Map from team ID to team object for quick lookups
 */
export function createTeamMap(teams: Team[]): TeamMap {
  const map = new Map<number, Team>();
  for (const team of teams) {
    map.set(team.id, team);
  }
  return map;
}

/**
 * Gets a team name from the team map, with fallback
 */
export function getTeamName(teamMap: TeamMap, teamId: number): string {
  return teamMap.get(teamId)?.name ?? `Team ${teamId}`;
}

/**
 * Gets sorted date keys from a grouped games map.
 * Defaults to oldest date first; pass `desc` for newest date first.
 */
export function getSortedDateKeys(
  groupedGames: Map<string, Game[]>,
  order: GameSortOrder = 'asc'
): string[] {
  const direction = sortDirection(order);
  return Array.from(groupedGames.keys()).sort(
    (a, b) => direction * (new Date(a).getTime() - new Date(b).getTime())
  );
}

/**
 * Determines how a specific team fared in a completed game.
 * Returns 'win', 'loss', or 'tie'; null when the game is not completed
 * or the team did not play in it.
 */
export function getTeamGameResult(
  game: Game,
  teamId: number
): 'win' | 'loss' | 'tie' | null {
  if (game.status !== 'completed') {
    return null;
  }

  if (game.homeTeamId !== teamId && game.awayTeamId !== teamId) {
    return null;
  }

  const isHome = game.homeTeamId === teamId;
  const teamScore = isHome ? game.homeScore : game.awayScore;
  const opponentScore = isHome ? game.awayScore : game.homeScore;

  if (teamScore > opponentScore) {
    return 'win';
  } else if (teamScore < opponentScore) {
    return 'loss';
  } else {
    return 'tie';
  }
}
