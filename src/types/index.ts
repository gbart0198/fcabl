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
export type Role = 'admin' | 'user';

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  role?: Role;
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

// Admin Types

/**
 * Player record. Shape varies by endpoint:
 * - GET /player/           → id, userId, teamId, jerseyNumber only
 * - GET /player/:id?include=user → adds feeRemainder, firstName, lastName, email, phoneNumber, role, createdAt, updatedAt
 * - teamName is only present on GET /team/:id/roster; resolve via team list when needed.
 */
export interface AdminPlayer {
  id: number;
  userId: number;
  teamId?: number | null;
  jerseyNumber?: number | null;
  feeRemainder?: number;
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  role?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpdatePlayerPayload {
  id: number;
  teamId: number | null;
  registrationFeeDue: number;
  jerseyNumber: number | null;
}

export interface UpdateTeamPayload {
  name: string;
}

/** Team returned by GET /team with optional embedded players */
export interface TeamWithPlayers extends Team {
  players?: AdminPlayer[];
}

/**
 * User record returned by GET /user (admin only).
 * NOTE: createdAt, updatedAt, and phoneNumber are NOT returned by GET /user list endpoint.
 * They may be available from GET /user/:id/player (returns user record).
 */
export interface AdminUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  role: string;
  createdAt?: string;
  updatedAt?: string;
}

export type PaymentStatus = 'completed' | 'pending' | 'failed';

/**
 * Payment record returned by GET /payment (admin only).
 * amount is in cents (e.g. 5000 = $50.00).
 */
export interface AdminPayment {
  id: number;
  playerId: number;
  transactionId: string;
  amount: number;
  status: PaymentStatus;
  paymentDate: string;
}
