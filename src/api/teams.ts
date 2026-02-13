import { apiClient } from './client';
import type { Team, TeamsResponse } from '../types';

export function fetchTeams(): Promise<TeamsResponse> {
  return apiClient<TeamsResponse>('/team');
}

export function fetchTeam(id: number): Promise<Team> {
  return apiClient<Team>(`/team/${id}`);
}
