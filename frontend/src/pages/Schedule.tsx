import { Component, Show, createResource } from "solid-js";
import { fetchGames } from "../api/games";
import { fetchTeams } from "../api/teams";
import { createTeamMap } from "../utils/schedule";
import { ScheduleList } from "../components/schedule";

export const LoadingState: Component<{ message: string }> = (props) => (
    <div class="flex flex-col items-center justify-center py-16">
        <div class="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mb-4" />
        <p class="text-gray-600">{props.message}</p>
    </div>
);

const ErrorState: Component<{ message: string }> = (props) => (
    <div class="relative bg-red-50 rounded-xl overflow-hidden border border-red-200 p-6 text-center">
        <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-400 to-red-600" />
        <div class="w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <svg class="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
        </div>
        <h2 class="text-xl font-semibold text-red-700 mb-2">
            Unable to load schedule
        </h2>
        <p class="text-red-600">{props.message}</p>
    </div>
);

const EmptyState: Component = () => (
    <div class="relative bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 p-8 text-center">
        <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary to-secondary" />
        <div class="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-primary to-primary-dark rounded-full flex items-center justify-center">
            <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
        </div>
        <h2 class="text-2xl font-semibold text-gray-700 mb-4">
            No Games Scheduled
        </h2>
        <p class="text-gray-600">Check back soon for upcoming games and results.</p>
    </div>
);

const Schedule: Component = () => {
    const [gamesData] = createResource(fetchGames);
    const [teamsData] = createResource(fetchTeams);

    const isLoading = () => gamesData.loading || teamsData.loading;
    const hasError = () => gamesData.error || teamsData.error;
    const errorMessage = () =>
        gamesData.error?.message ?? teamsData.error?.message ?? "Unknown error";

    const games = () => gamesData()?.data ?? [];
    const teamMap = () => createTeamMap(teamsData()?.data ?? []);
    const hasGames = () => games().length > 0;

    return (
        <div class="min-h-screen bg-gray-50 py-8 sm:py-16">
            <h1 class="text-4xl font-bold text-primary mb-8 text-center">
                Schedule & Results
            </h1>
            <div class="container mx-auto px-4 max-w-3xl">
                <Show when={isLoading()}>
                    <LoadingState message="Loading schedules..." />
                </Show>

                <Show when={!isLoading() && hasError()}>
                    <ErrorState message={errorMessage()} />
                </Show>

                <Show when={!isLoading() && !hasError() && !hasGames()}>
                    <EmptyState />
                </Show>

                <Show when={!isLoading() && !hasError() && hasGames()}>
                    <ScheduleList games={games()} teamMap={teamMap()} />
                </Show>
            </div>
        </div>
    );
};

export default Schedule;
