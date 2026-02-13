import { Component, createResource, For, Show } from 'solid-js';
import { fetchTeams } from '../api/teams';
import Card from '../components/ui/Card';
import type { Team } from '../types';

const Teams: Component = () => {
  const [teams] = createResource<Team[]>(fetchTeams);

  return (
    <div class="min-h-screen bg-gray-50 py-16">
      <div class="container mx-auto px-4">
        <h1 class="text-4xl font-bold text-navy mb-8 text-center">
          League Teams
        </h1>

        <Show when={teams.loading}>
          <div class="flex justify-center items-center py-12">
            <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-navy"></div>
          </div>
        </Show>

        <Show when={teams.error}>
          <div class="max-w-2xl mx-auto bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <div class="text-4xl mb-4">⚠️</div>
            <h2 class="text-xl font-semibold text-red-700 mb-2">
              Unable to Load Teams
            </h2>
            <p class="text-red-600">
              {teams.error?.message || 'An error occurred while fetching teams. Please try again later.'}
            </p>
            <p class="text-sm text-gray-500 mt-4">
              Make sure the backend server is running on port 8080.
            </p>
          </div>
        </Show>

        <Show when={teams() && teams()!.length === 0}>
          <div class="max-w-2xl mx-auto bg-white rounded-lg shadow-md p-8 text-center">
            <div class="text-6xl mb-4">🏀</div>
            <h2 class="text-2xl font-semibold text-gray-700 mb-4">
              No Teams Yet
            </h2>
            <p class="text-gray-600">
              Teams will appear here once registration begins. Be the first to register your team!
            </p>
          </div>
        </Show>

        <Show when={teams() && teams()!.length > 0}>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <For each={teams()}>
              {(team) => (
                <Card class="hover:shadow-lg transition-shadow">
                  <div class="flex items-center gap-4">
                    <div class="w-16 h-16 bg-navy rounded-full flex items-center justify-center text-white text-2xl font-bold">
                      {team.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 class="text-xl font-semibold text-navy">
                        {team.name}
                      </h3>
                      <p class="text-sm text-gray-500">
                        Joined {new Date(team.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </Card>
              )}
            </For>
          </div>
        </Show>

        <div class="mt-12 text-center">
          <p class="text-gray-600">
            Want to join the league?{' '}
            <a href="/" class="text-gold hover:underline font-semibold">
              Register your team today!
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Teams;
