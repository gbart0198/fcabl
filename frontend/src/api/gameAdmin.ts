import { apiClient } from "./client";
import type {
  Game,
  UpdateGamePayload,
  PatchGamePayload,
  GameDetail,
  CreateGamePayload,
  CreateGameDetailPayload,
  UpdateGameDetailPayload,
  Player,
} from "@/types";

interface DataWrapper<T> {
  data: T;
}

export async function fetchAllGames(): Promise<Game[]> {
  const res = await apiClient<DataWrapper<Game[]>>(
    "/game?include=teams,stats",
  );
  return res.data;
}

export async function createGame(payload: CreateGamePayload): Promise<number> {
  const res = await apiClient<DataWrapper<number>>("/game", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateGame(
  id: number,
  payload: UpdateGamePayload,
): Promise<Game | undefined> {
  const res = await apiClient<DataWrapper<Game>>(`/game/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return res?.data;
}

export async function patchGame(
  id: number,
  payload: PatchGamePayload,
): Promise<Game | undefined> {
  const res = await apiClient<DataWrapper<Game>>(`/game/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return res?.data;
}

export async function deleteGame(id: number): Promise<void> {
  await apiClient<void>(`/game/${id}`, {
    method: "DELETE",
  });
}

export async function fetchGameDetails(gameId: number): Promise<GameDetail[]> {
  const res = await apiClient<DataWrapper<GameDetail[]>>(
    `/game-detail?gameId=${gameId}&include=player`,
  );
  return res.data;
}

export async function createGameDetail(
  payload: CreateGameDetailPayload,
): Promise<GameDetail | undefined> {
  const res = await apiClient<DataWrapper<GameDetail>>("/game-detail", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res?.data;
}

export async function updateGameDetail(
  id: number,
  payload: UpdateGameDetailPayload,
): Promise<GameDetail | undefined> {
  const res = await apiClient<DataWrapper<GameDetail>>(`/game-detail/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return res?.data;
}

export async function deleteGameDetail(id: number): Promise<void> {
  await apiClient<void>(`/game-detail/${id}`, {
    method: "DELETE",
  });
}

export async function bulkDeleteGameDetails(gameId: number): Promise<void> {
  await apiClient<void>(`/game-detail?gameId=${gameId}`, {
    method: "DELETE",
  });
}

export async function fetchTeamRoster(teamId: number): Promise<Player[]> {
  const res = await apiClient<DataWrapper<Player[]>>(`/team/${teamId}/roster`);
  return res.data;
}

export async function bulkCreateGames(
  payload: CreateGamePayload[],
): Promise<void> {
  await apiClient<void>(`/game/bulk`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function backupAndDeleteSchedule(): Promise<void> {
  await apiClient<void>("/game/reset", {
    method: "POST",
  });
}
