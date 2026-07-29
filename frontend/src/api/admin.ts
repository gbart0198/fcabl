import { apiClient } from "./client";
import type {
  Team,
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
 * Partial update for a user's player fields (team assignment, jersey number).
 * PATCH /user/:id — self or admin; admin bypasses the ownership check.
 * There is no `/player` resource in the backend — players are just `User`
 * records, so team/jersey assignment goes through the user endpoint. The
 * backend responds 204 No Content, and `registrationFeeDue`/`id` are not
 * used by this endpoint (fee amounts are set at account creation time).
 */
export async function updatePlayer(
  id: number,
  payload: UpdatePlayerPayload,
): Promise<void> {
  await apiClient<void>(`/user/${id}`, {
    method: "PATCH",
    body: JSON.stringify({
      teamId: payload.teamId,
      jerseyNumber: payload.jerseyNumber,
    }),
  });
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
