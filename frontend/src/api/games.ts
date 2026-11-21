import { apiClient } from './client';
import type { Game, GamesResponse } from '../types';

interface DataWrapper<T> {
  data: T;
}

export function fetchGames(): Promise<GamesResponse> {
  return apiClient<GamesResponse>('/game?include=teams');
}

export async function fetchGameById(id: number): Promise<Game> {
  const res = await apiClient<DataWrapper<Game>>(
    `/game/${id}?include=teams,stats`,
  );
  return res.data;
}
