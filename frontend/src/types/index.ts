// API Types - matching backend models
export interface Team {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export type GameStatus = 'completed' | 'scheduled';

export interface PlayerStat {
  id: number;
  gameId: number;
  playerId: number;
  score: number;
  teamId: number;
  firstName: string;
  lastName: string;
  jerseyNumber?: number;
}

export interface Game {
  id: number;
  homeTeamId: number;
  awayTeamId: number;
  homeScore: number;
  awayScore: number;
  gameTime: string;
  status: GameStatus;
  homeStats?: PlayerStat[];
  awayStats?: PlayerStat[];
}

export interface GamesResponse {
  data: Game[];
}

export interface TeamsResponse {
  data: Team[];
}

export type TeamMap = Map<number, Team>;

export interface NavItem {
  label: string;
  href: string;
}

export interface CarouselImage {
  id: number;
  alt: string;
}

export interface Sponsor {
  id: number;
  name: string;
}
