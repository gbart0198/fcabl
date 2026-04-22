import { apiClient } from "./client";
import type {
  Team,
  AdminPlayer,
  AdminUser,
  AdminPayment,
  UpdatePlayerPayload,
  UpdateTeamPayload,
  TeamWithPlayers,
} from "@/types";

interface DataWrapper<T> {
  data: T;
}

/**
 * Fetches all teams, optionally with embedded player rosters.
 * GET /team?include=players
 */
export async function fetchTeamsWithPlayers(): Promise<TeamWithPlayers[]> {
  const res = await apiClient<DataWrapper<TeamWithPlayers[]>>(
    "/team?include=players",
  );
  return res.data;
}

/**
 * Renames a team (full replace).
 * PUT /team/:id — admin only.
 */
export async function updateTeam(
  id: number,
  payload: UpdateTeamPayload,
): Promise<Team> {
  return await apiClient<Team>(`/team/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

/**
 * Full-replace update for a player record.
 * PUT /player/:id — any authenticated user.
 * Used to assign/unassign team and update jersey number.
 */
export async function updatePlayer(
  id: number,
  payload: UpdatePlayerPayload,
): Promise<AdminPlayer> {
  const res = await apiClient<DataWrapper<AdminPlayer>>(`/player/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return res.data;
}

/**
 * Fetches all user accounts.
 * GET /user — admin only.
 */
export async function fetchAllUsers(): Promise<AdminUser[]> {
  const res = await apiClient<DataWrapper<AdminUser[]>>("/user");
  return res.data;
}

/**
 * Fetches all payments for a given user.
 * GET /payment?userId=:id — admin only.
 */
export async function fetchPlayerPayments(
  userId: number,
): Promise<AdminPayment[]> {
  const res = await apiClient<DataWrapper<AdminPayment[]>>(
    `/payment?userId=${userId}`,
  );
  return res.data;
}

/**
 * Fetches all payment records across all players.
 * GET /payment — admin only.
 */
export async function fetchAllPayments(): Promise<AdminPayment[]> {
  const res = await apiClient<DataWrapper<AdminPayment[]>>("/payment");
  return res.data;
}
