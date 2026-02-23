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

// Team Detail Types
export interface TeamRecord {
  wins: number;
  losses: number;
}

export interface TeamWithRecord extends Team {
  record: TeamRecord;
}

export interface Player {
  id: number;
  firstName: string;
  lastName: string;
  jerseyNumber?: number;
  teamId: number;
}

export interface TeamDetailResponse {
  data: TeamWithRecord;
}

export interface RosterResponse {
  data: Player[];
}

export interface TeamStatsResponse {
  data: PlayerStat[];
}

export interface TeamScheduleResponse {
  data: Game[];
}

export interface NavItem {
  label: string;
  href: string;
}

// Auth Types
export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  role?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
}

export interface CarouselImage {
  id: number;
  alt: string;
}

export interface Sponsor {
  id: number;
  name: string;
}
