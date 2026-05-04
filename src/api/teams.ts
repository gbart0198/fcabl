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

type TeamResponse = Team | DataWrapper<Team> | DataWrapper<Team[]>;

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

export async function fetchTeam(id: number): Promise<Team> {
    const res = await apiClient<TeamResponse>(`/team/${id}`);

    if ('data' in res) {
        const team = Array.isArray(res.data) ? res.data[0] : res.data;
        if (!team) {
            throw new Error('Team information unavailable.');
        }
        return team;
    }

    return res;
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
