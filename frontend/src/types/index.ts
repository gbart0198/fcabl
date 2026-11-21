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

export interface Game {
    id: number;
    homeTeamId: number;
    awayTeamId: number;
    homeScore: number;
    awayScore: number;
    gameTime: string;
    status: GameStatus;
    isPlayoff: boolean;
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

export interface TeamWithPlayers extends Team {
    players?: AdminPlayer[];
}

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

export interface AdminPayment {
    id: number;
    userId: number;
    transactionId: string;
    amount: number;
    status: PaymentStatus;
    paymentDate: string;
}

export interface UpdateGamePayload {
    homeTeamId: number;
    awayTeamId: number;
    gameTime: string;
    homeScore: number;
    awayScore: number;
    status: GameStatus;
    isPlayoff?: boolean;
}

export interface PatchGamePayload {
    homeTeamId?: number;
    awayTeamId?: number;
    gameTime?: string;
    homeScore?: number;
    awayScore?: number;
    status?: GameStatus;
    isPlayoff?: boolean;
}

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

export interface CreateGameDetailPayload {
    gameId: number;
    userId: number;
    score: number;
    teamId?: number;
}

export interface UpdateGameDetailPayload {
    gameId: number;
    userId: number;
    score: number;
    teamId?: number;
}
