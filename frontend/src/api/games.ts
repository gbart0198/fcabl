import { apiClient } from './client';
import type { Game, GamesResponse } from '../types';

interface DataWrapper<T> {
  data: T;
}

/**
 * Fetches all games with embedded team names.
 * Stats are intentionally excluded — they load lazily per game via fetchGameById.
 * GET /game?include=teams
 */
export function fetchGames(): Promise<GamesResponse> {
  return apiClient<GamesResponse>('/game?include=teams');
}

/**
 * Fetches a single game by ID with team names and player stats embedded.
 * GET /game/:id?include=teams,stats — public endpoint.
 */
export async function fetchGameById(id: number): Promise<Game> {
  const res = await apiClient<DataWrapper<Game>>(
    `/game/${id}?include=teams,stats`,
  );
  return res.data;
}
