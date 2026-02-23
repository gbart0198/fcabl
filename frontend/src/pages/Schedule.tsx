import { Component, Show, createResource } from "solid-js";
import { fetchGames } from "../api/games";
import { fetchTeams } from "../api/teams";
import { createTeamMap } from "../utils/schedule";
import { ScheduleList } from "../components/schedule";

export const LoadingState: Component<{ message: string }> = (props) => (
  <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 4rem 0;">
    <div
      style="width: 3rem; height: 3rem; border-radius: 50%; border: 3px solid rgba(212,185,63,0.2); border-top-color: #d4b93f; animation: spin 0.8s linear infinite; margin-bottom: 1rem;"
    />
    <p style="color: rgba(255,255,255,0.4); font-size: 0.9rem;">{props.message}</p>
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
);

const ErrorState: Component<{ message: string }> = (props) => (
  <div style="position: relative; background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.25); border-radius: 12px; overflow: hidden; padding: 1.5rem; text-align: center;">
    <div style="position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, #ef4444, #dc2626);" />
    <div style="width: 3rem; height: 3rem; margin: 0 auto 1rem; background: rgba(239,68,68,0.12); border-radius: 50%; display: flex; align-items: center; justify-content: center;">
      <svg style="width: 1.5rem; height: 1.5rem; color: #f87171;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    </div>
    <h2 style="font-size: 1.1rem; font-weight: 600; color: #fca5a5; margin-bottom: 0.4rem;">
      Unable to load schedule
    </h2>
    <p style="color: rgba(252,165,165,0.7); font-size: 0.875rem;">{props.message}</p>
  </div>
);

const EmptyState: Component = () => (
  <div style="position: relative; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); border-radius: 12px; overflow: hidden; padding: 2rem; text-align: center;">
    <div style="position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, #d4b93f, #b4992f);" />
    <div style="width: 4rem; height: 4rem; margin: 0 auto 1rem; background: linear-gradient(135deg, #d4b93f, #b4992f); border-radius: 50%; display: flex; align-items: center; justify-content: center;">
      <svg style="width: 2rem; height: 2rem; color: #0d1b2e;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    </div>
    <h2 style="font-size: 1.25rem; font-weight: 600; color: rgba(255,255,255,0.85); margin-bottom: 0.5rem;">
      No Games Scheduled
    </h2>
    <p style="color: rgba(255,255,255,0.4); font-size: 0.875rem;">Check back soon for upcoming games and results.</p>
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
    <div class="min-h-screen py-10 sm:py-16">
      <h1
        style="font-family: 'Barlow Condensed', sans-serif; font-size: clamp(1.75rem, 5vw, 2.75rem); font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #ffffff; text-align: center; margin-bottom: 2rem;"
      >
        Schedule &amp; Results
      </h1>
      <div class="container mx-auto px-4 max-w-3xl">
        <Show when={isLoading()}>
          <LoadingState message="Loading schedule..." />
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
