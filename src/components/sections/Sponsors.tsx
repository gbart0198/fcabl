import { For } from 'solid-js';
import { sponsors } from '../../utils/constants';

export default function Sponsors() {
  return (
    <section class="py-16 px-4 bg-gray-50">
      <div class="max-w-4xl mx-auto">
        <h2 class="text-3xl font-bold text-primary text-center mb-8">
          Our Sponsors
        </h2>

        <div class="grid grid-cols-2 md:grid-cols-4 gap-6">
          <For each={sponsors}>
            {(sponsor) => (
              <div class="bg-white rounded-lg shadow-sm p-6 flex items-center justify-center aspect-square hover:shadow-md transition-shadow">
                <div class="text-center">
                  {/* Placeholder Logo */}
                  <div class="w-16 h-16 mx-auto mb-3 bg-gray-100 rounded-full flex items-center justify-center">
                    <svg
                      class="w-8 h-8 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                      />
                    </svg>
                  </div>
                  <span class="text-gray-600 font-medium">{sponsor.name}</span>
                </div>
              </div>
            )}
          </For>
        </div>
      </div>
    </section>
  );
}
