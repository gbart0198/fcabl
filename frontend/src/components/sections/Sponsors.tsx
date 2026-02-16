import { For } from 'solid-js';
import { sponsors } from '../../utils/constants';

export default function Sponsors() {
    return (
        <section class="py-16 px-4 bg-gray-50">
            <div class="max-w-4xl mx-auto">
                <h2 class="text-3xl font-bold text-primary text-center mb-8">
                    Our Sponsors
                </h2>

                <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <For each={sponsors}>
                        {(sponsor) => (
                            <div class="group relative bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border border-gray-100">
                                {/* Accent bar */}
                                <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary-light to-primary-dark" />
                                <div class="p-6 flex items-center justify-center aspect-square">
                                    <div class="text-center">
                                        {/* Placeholder Logo */}
                                        <div class="w-16 h-16 mx-auto mb-3 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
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
                                        <span class="text-gray-700 font-medium group-hover:text-primary transition-colors">{sponsor.name}</span>
                                    </div>
                                </div>
                                {/* Bottom hover indicator */}
                                <div class="absolute bottom-0 left-0 right-0 h-0.5 bg-secondary transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
                            </div>
                        )}
                    </For>
                </div>
            </div>
        </section>
    );
}
