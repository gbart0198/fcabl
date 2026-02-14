import { Component, Show, createResource } from "solid-js";
import { fetchGames } from "../api/games";
import { fetchTeams } from "../api/teams";
import { createTeamMap } from "../utils/schedule";
import { ScheduleList } from "../components/schedule";

const LoadingState: Component<{ message: string }> = (props) => (
  <div class="flex flex-col items-center justify-center py-16">
    <div class="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mb-4" />
    <p class="text-gray-600">{props.message}</p>
  </div>
);

const ErrorState: Component<{ message: string }> = (props) => (
  <div class="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
    <div class="text-red-500 text-4xl mb-4">!</div>
    <h2 class="text-xl font-semibold text-red-700 mb-2">
      Unable to load schedule
    </h2>
    <p class="text-red-600">{props.message}</p>
  </div>
);

const EmptyState: Component = () => (
  <div class="bg-white rounded-lg shadow-md p-8 text-center">
    <div class="text-6xl mb-4">📅</div>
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
      <div class="container mx-auto px-4 max-w-3xl">
        <h1 class="text-3xl sm:text-4xl font-bold text-primary mb-8 text-center">
          Game Schedule
        </h1>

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
