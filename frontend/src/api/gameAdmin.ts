import { apiClient } from "./client";
import type {
  AdminGame,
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

// ─── Games ────────────────────────────────────────────────────────────────────

/**
 * Fetches all games with team names and player stats embedded.
 * GET /game?include=teams,stats
 */
export async function fetchAllGames(): Promise<AdminGame[]> {
  const res = await apiClient<DataWrapper<AdminGame[]>>(
    "/game?include=teams,stats",
  );
  return res.data;
}

/**
 * Fetches a single game by ID with team names and player stats.
 * GET /game/:id?include=teams,stats
 */
export async function fetchGameById(id: number): Promise<AdminGame> {
  const res = await apiClient<DataWrapper<AdminGame>>(
    `/game/${id}?include=teams,stats`,
  );
  return res.data;
}

/**
 * Creates a single scheduled game (no score).
 * POST /game — admin only.
 */
export async function createGame(payload: CreateGamePayload): Promise<number> {
  const res = await apiClient<DataWrapper<number>>("/game", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

/**
 * Full-replace update for a game.
 * PUT /game/:id — admin only.
 */
export async function updateGame(
  id: number,
  payload: UpdateGamePayload,
): Promise<AdminGame | undefined> {
  const res = await apiClient<DataWrapper<AdminGame>>(`/game/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return res?.data;
}

/**
 * Partial update for a game (e.g., quick score update).
 * PATCH /game/:id — admin only.
 */
export async function patchGame(
  id: number,
  payload: PatchGamePayload,
): Promise<AdminGame | undefined> {
  const res = await apiClient<DataWrapper<AdminGame>>(`/game/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return res?.data;
}

/**
 * Deletes a game and all associated game details.
 * DELETE /game/:id — admin only.
 */
export async function deleteGame(id: number): Promise<void> {
  await apiClient<void>(`/game/${id}`, {
    method: "DELETE",
  });
}

// ─── Game Details (Player Stats) ──────────────────────────────────────────────

/**
 * Fetches all game details for a specific game with player info.
 * GET /game-detail?gameId=:id&include=player
 */
export async function fetchGameDetails(gameId: number): Promise<GameDetail[]> {
  const res = await apiClient<DataWrapper<GameDetail[]>>(
    `/game-detail?gameId=${gameId}&include=player`,
  );
  return res.data;
}

/**
 * Creates a new game detail (player stat).
 * POST /game-detail — admin only.
 */
export async function createGameDetail(
  payload: CreateGameDetailPayload,
): Promise<GameDetail | undefined> {
  const res = await apiClient<DataWrapper<GameDetail>>("/game-detail", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res?.data;
}

/**
 * Updates a game detail's score.
 * PATCH /game-detail/:id — admin only.
 */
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

/**
 * Deletes a single game detail by ID.
 * DELETE /game-detail/:id — admin only.
 */
export async function deleteGameDetail(id: number): Promise<void> {
  await apiClient<void>(`/game-detail/${id}`, {
    method: "DELETE",
  });
}

/**
 * Bulk deletes all game details for a game.
 * DELETE /game-detail?gameId=:id — admin only.
 */
export async function bulkDeleteGameDetails(gameId: number): Promise<void> {
  await apiClient<void>(`/game-detail?gameId=${gameId}`, {
    method: "DELETE",
  });
}

// ─── Team Rosters ─────────────────────────────────────────────────────────────

/**
 * Fetches a team's roster (list of players).
 * GET /team/:id/roster — public endpoint.
 */
export async function fetchTeamRoster(teamId: number): Promise<Player[]> {
  const res = await apiClient<DataWrapper<Player[]>>(`/team/${teamId}/roster`);
  return res.data;
}

/**
 * Bulk creates multiple games
 * POST /game/bulk - Admin endpoint.
 */
export async function bulkCreateGames(
  payload: CreateGamePayload[],
): Promise<void> {
  await apiClient<void>(`/game/bulk`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/**
 * Backs up existing schedule to historical table and deletes from the games table.
 * This is used to create a new schedule.
 * POST /game/reset
 */
export async function backupAndDeleteSchedule(): Promise<void> {
  await apiClient<void>("/game/reset", {
    method: "POST",
  });
}
