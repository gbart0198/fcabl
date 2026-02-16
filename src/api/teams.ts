import { apiClient } from './client';
import type {
  Team,
  TeamsResponse,
  TeamDetailResponse,
  RosterResponse,
  TeamStatsResponse,
  TeamScheduleResponse,
} from '../types';

export function fetchTeams(): Promise<TeamsResponse> {
  return apiClient<TeamsResponse>('/team');
}

export function fetchTeam(id: number): Promise<Team> {
  return apiClient<Team>(`/team/${id}`);
}

export function fetchTeamDetail(id: number): Promise<TeamDetailResponse> {
  return apiClient<TeamDetailResponse>(`/team/${id}`);
}

export function fetchTeamRoster(id: number): Promise<RosterResponse> {
  return apiClient<RosterResponse>(`/team/${id}/roster`);
}

export function fetchTeamStats(id: number): Promise<TeamStatsResponse> {
  return apiClient<TeamStatsResponse>(`/team/${id}/stats`);
}

export function fetchTeamSchedule(id: number): Promise<TeamScheduleResponse> {
  return apiClient<TeamScheduleResponse>(`/team/${id}/schedule`);
}
