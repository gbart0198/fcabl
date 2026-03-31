import { apiClient } from './client';
import type {
    Team,
    TeamsResponse,
    TeamDetailResponse,
    RosterResponse,
    TeamStatsResponse,
    TeamScheduleResponse,
} from '../types';

interface DataWrapper<T> {
    data: T;
}

export function fetchTeams(): Promise<TeamsResponse> {
    return apiClient<TeamsResponse>('/team');
}

/**
 * Creates a new team with the given name.
 * POST /team — any authenticated user.
 * @returns The newly created Team object.
 */
export async function createTeam(name: string): Promise<Team> {
    const res = await apiClient<DataWrapper<Team>>('/team', {
        method: 'POST',
        body: JSON.stringify({ name }),
    });
    return res.data;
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
