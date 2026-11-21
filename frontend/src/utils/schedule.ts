import type { Game, Team, TeamMap } from '../types';

export type GameSortOrder = 'asc' | 'desc';

const sortDirection = (order: GameSortOrder): number => (order === 'desc' ? -1 : 1);

export function getLocalDateKey(gameTime: string): string {
  const date = new Date(gameTime);
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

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

export function formatGameDate(dateString: string): string {
  const date = new Date(dateString + 'T00:00:00');
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatGameTime(gameTime: string): string {
  const date = new Date(gameTime);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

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

export function createTeamMap(teams: Team[]): TeamMap {
  const map = new Map<number, Team>();
  for (const team of teams) {
    map.set(team.id, team);
  }
  return map;
}

export function getTeamName(teamMap: TeamMap, teamId: number): string {
  return teamMap.get(teamId)?.name ?? `Team ${teamId}`;
}

export function getSortedDateKeys(
  groupedGames: Map<string, Game[]>,
  order: GameSortOrder = 'asc'
): string[] {
  const direction = sortDirection(order);
  return Array.from(groupedGames.keys()).sort(
    (a, b) => direction * (new Date(a).getTime() - new Date(b).getTime())
  );
}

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
