import { apiClient } from './client';
import type { GamesResponse } from '../types';

export function fetchGames(): Promise<GamesResponse> {
  return apiClient<GamesResponse>('/game?include=team,stats');
}
