export interface Team {
    id: number;
    name: string;
    createdAt: string;
    updatedAt: string;
}

export type GameStatus = "completed" | "scheduled";

export interface PlayerStat {
    id: number;
    gameId: number;
    userId: number;
    score: number;
    teamId: number;
    firstName: string;
    lastName: string;
    jerseyNumber?: number;
}

/**
 * Unified game record used everywhere games are displayed.
 * Team names and player stats are embedded when requested via
 * `include=teams,stats` on the game endpoints.
 */
export interface Game {
    id: number;
    homeTeamId: number;
    awayTeamId: number;
    homeScore: number;
    awayScore: number;
    gameTime: string;
    status: GameStatus;
    isPlayoff?: boolean;
    homeTeamName?: string;
    awayTeamName?: string;
    homeStats?: PlayerStat[];
    awayStats?: PlayerStat[];
    createdAt?: string;
    updatedAt?: string;
}

export interface CreateGamePayload {
    homeTeamId: number;
    awayTeamId: number;
    gameTime: string;
    isPlayoff?: boolean;
}

export interface GamesResponse {
    data: Game[];
}

export interface TeamsResponse {
    data: Team[];
}

export type TeamMap = Map<number, Team>;

export interface TeamRecord {
    wins: number;
    losses: number;
}

export interface TeamWithRecord extends Team {
    record: TeamRecord;
}

export interface Player {
    id: number;
    userId: number;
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

export interface Route {
    label: string;
    href: string;
}

// Auth Types
export type Role = "admin" | "user";

export interface User {
    id: number;
    email: string;
    firstName: string;
    lastName: string;
    phoneNumber?: string;
    role?: Role;
    teamId?: number | null;
    jerseyNumber?: number | null;
    feeRemainder?: number;
    emailVerified?: boolean;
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
 * They are available from GET /user/:id.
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
    jerseyNumber?: number;
    feeRemainder?: number;
    emailVerified: boolean;
    teamId?: number | null;
}

export type PaymentStatus = "completed" | "pending" | "failed";

/**
 * Payment record returned by GET /payment (admin only).
 * amount is in cents (e.g. 5000 = $50.00).
 */
export interface AdminPayment {
    id: number;
    userId: number;
    transactionId: string;
    amount: number;
    status: PaymentStatus;
    paymentDate: string;
}

// ─── Game Admin Types ─────────────────────────────────────────────────────────

/**
 * Payload for updating a game (PUT /game/:id).
 * All fields required for full replacement.
 */
export interface UpdateGamePayload {
    homeTeamId: number;
    awayTeamId: number;
    gameTime: string;
    homeScore: number;
    awayScore: number;
    status: GameStatus;
    isPlayoff?: boolean;
}

/**
 * Payload for partial game update (PATCH /game/:id).
 * Only provided fields are updated.
 */
export interface PatchGamePayload {
    homeTeamId?: number;
    awayTeamId?: number;
    gameTime?: string;
    homeScore?: number;
    awayScore?: number;
    status?: GameStatus;
    isPlayoff?: boolean;
}

/**
 * Game detail (player stat) record.
 * Represents a single player's score contribution in a game.
 */
export interface GameDetail {
    id: number;
    gameId: number;
    userId: number;
    score: number;
    teamId?: number;
    firstName?: string;
    lastName?: string;
    jerseyNumber?: number;
}

/**
 * Payload for creating a game detail (POST /game-detail).
 */
export interface CreateGameDetailPayload {
    gameId: number;
    userId: number;
    score: number;
    teamId?: number;
}

/**
 * Payload for updating a game detail (PATCH /game-detail/:id).
 */
export interface UpdateGameDetailPayload {
    gameId: number;
    userId: number;
    score: number;
    teamId?: number;
}
