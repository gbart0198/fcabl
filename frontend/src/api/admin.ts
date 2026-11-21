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

export async function fetchTeamsWithPlayers(): Promise<TeamWithPlayers[]> {
  const res = await apiClient<DataWrapper<TeamWithPlayers[]>>(
    "/team?include=players",
  );
  return res.data;
}

export async function updateTeam(
  id: number,
  payload: UpdateTeamPayload,
): Promise<Team> {
  return await apiClient<Team>(`/team/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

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

export async function fetchAllUsers(): Promise<AdminUser[]> {
  const res = await apiClient<DataWrapper<AdminUser[]>>("/user");
  return res.data;
}

export async function fetchPlayerPayments(
  userId: number,
): Promise<AdminPayment[]> {
  const res = await apiClient<DataWrapper<AdminPayment[]>>(
    `/payment?userId=${userId}`,
  );
  return res.data;
}

export async function fetchAllPayments(): Promise<AdminPayment[]> {
  const res = await apiClient<DataWrapper<AdminPayment[]>>("/payment");
  return res.data;
}
