import { apiClient, ApiError } from './client';
import type {
  Team,
  AdminPlayer,
  AdminUser,
  AdminPayment,
  UpdatePlayerPayload,
  UpdateTeamPayload,
  TeamWithPlayers,
} from '@/types';

interface DataWrapper<T> {
  data: T;
}

/**
 * Fetches all teams, optionally with embedded player rosters.
 * GET /team?include=players
 */
export async function fetchTeamsWithPlayers(): Promise<TeamWithPlayers[]> {
  const res = await apiClient<DataWrapper<TeamWithPlayers[]>>('/team?include=players');
  return res.data;
}

/**
 * Renames a team (full replace).
 * PUT /team/:id — admin only.
 */
export async function updateTeam(id: number, payload: UpdateTeamPayload): Promise<Team> {
  const res = await apiClient<DataWrapper<Team>>(`/team/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return res.data;
}

/**
 * Fetches all player records with user info embedded.
 * GET /player/?include=user — public endpoint.
 * Returns players with teamId, jerseyNumber, firstName, lastName.
 * Note: feeRemainder is NOT available from this endpoint; use fetchPlayerById for that.
 */
export async function fetchAllPlayers(): Promise<AdminPlayer[]> {
  const res = await apiClient<DataWrapper<AdminPlayer[]>>('/player/?include=user');
  return res.data;
}

/**
 * Full-replace update for a player record.
 * PUT /player/:id — any authenticated user.
 * Used to assign/unassign team and update jersey number.
 */
export async function updatePlayer(id: number, payload: UpdatePlayerPayload): Promise<AdminPlayer> {
  const res = await apiClient<DataWrapper<AdminPlayer>>(`/player/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return res.data;
}

/**
 * Fetches all user accounts.
 * GET /user — admin only.
 */
export async function fetchAllUsers(): Promise<AdminUser[]> {
  const res = await apiClient<DataWrapper<AdminUser[]>>('/user');
  return res.data;
}

/**
 * Resolves the player ID for a given user.
 * GET /player/?userId=:id — public endpoint.
 * Returns null if the user has no player profile.
 * NOTE: backend returns 500 (not empty array) when userId has no player — treated as null.
 */
export async function fetchPlayerIdForUser(userId: number): Promise<number | null> {
  try {
    const res = await apiClient<DataWrapper<AdminPlayer[]>>(`/player/?userId=${userId}`);
    return res.data[0]?.id ?? null;
  } catch {
    // Backend 500s when no player exists for the given userId
    return null;
  }
}

/**
 * Fetches full player details including feeRemainder and user info.
 * GET /player/:id?include=user — any authenticated user.
 * Returns null if no player exists with the given id (404).
 */
export async function fetchPlayerById(playerId: number): Promise<AdminPlayer | null> {
  try {
    const res = await apiClient<DataWrapper<AdminPlayer>>(`/player/${playerId}?include=user`);
    return res.data;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

/**
 * Fetches all payments for a given player.
 * GET /payment?playerId=:id — admin only.
 */
export async function fetchPlayerPayments(playerId: number): Promise<AdminPayment[]> {
  const res = await apiClient<DataWrapper<AdminPayment[]>>(`/payment?playerId=${playerId}`);
  return res.data;
}
