import { For } from 'solid-js';


export interface Sponsor {
    id: number;
    name: string;
}
// Sponsor Placeholders
const sponsors: Sponsor[] = [
    { id: 1, name: 'Sponsor 1' },
    { id: 2, name: 'Sponsor 2' },
    { id: 3, name: 'Sponsor 3' },
    { id: 4, name: 'Sponsor 4' },
];

export default function Sponsors() {
    return (
        <section
            style="background: rgba(255,255,255,0.015); border-bottom: 1px solid rgba(255,255,255,0.05);"
            class="py-16 px-4"
        >
            <div class="max-w-4xl mx-auto">
                <h2
                    style="font-family: 'Barlow Condensed', sans-serif; font-size: 2rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #ffffff;"
                    class="text-center mb-2"
                >
                    Our Sponsors
                </h2>
                <div
                    style="width: 2rem; height: 2px; background: linear-gradient(90deg, #d4b93f, #b4992f); margin: 0 auto 2.5rem; border-radius: 2px;"
                />

                <div class="grid grid-cols-1 md:grid-cols-4 gap-5">
                    <For each={sponsors}>
                        {(sponsor) => (
                            <div
                                style="position: relative; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); border-radius: 12px; overflow: hidden; transition: all 0.3s ease; cursor: pointer;"
                                class="group"
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.background = 'rgba(255,255,255,0.07)';
                                    e.currentTarget.style.borderColor = 'rgba(212,185,63,0.25)';
                                    e.currentTarget.style.transform = 'translateY(-2px)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
                                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.09)';
                                    e.currentTarget.style.transform = 'translateY(0)';
                                }}
                            >
                                {/* Gold top accent */}
                                <div style="position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, #d4b93f, #b4992f);" />
                                <div class="p-6 flex items-center justify-center aspect-square">
                                    <div class="text-center">
                                        {/* Placeholder Logo */}
                                        <div
                                            style="width: 4rem; height: 4rem; margin: 0 auto 0.75rem; background: rgba(212,185,63,0.10); border: 1px solid rgba(212,185,63,0.18); border-radius: 50%; display: flex; align-items: center; justify-content: center; transition: transform 0.3s ease;"
                                            class="group-hover:scale-105"
                                        >
                                            <svg
                                                style="width: 2rem; height: 2rem; color: #d4b93f;"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    stroke-linecap="round"
                                                    stroke-linejoin="round"
                                                    stroke-width="1.5"
                                                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                                                />
                                            </svg>
                                        </div>
                                        <span style="color: rgba(255,255,255,0.55); font-size: 0.85rem; font-weight: 500; transition: color 0.2s ease;" class="group-hover:text-secondary">
                                            {sponsor.name}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </For>
                </div>
            </div>
        </section>
    );
}
