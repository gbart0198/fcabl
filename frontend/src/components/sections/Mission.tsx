import { A } from '@solidjs/router';

export default function Mission() {
    return (
        <section class="section">
            <div class="app-container mission-content">
                <div class="eyebrow">About the league</div>
                <h2 class="display-lg" style="margin: 8px 0 0;">
                    A league built around the players.
                </h2>
                <div class="prose-fcabl" style="margin-top: 16px; font-size: 15.5px;">
                    <p>
                        We are dedicated to fostering camaraderie, promoting physical fitness, and
                        creating lasting friendships through the love of the game.
                    </p>
                </div>
                <A href="/bylaws" class="text-link">
                    Read the league bylaws
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                </A>
            </div>

            <style>{`
                .mission-content {
                    max-width: 760px;
                }

                .text-link {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    margin-top: 8px;
                    color: var(--brand);
                    font-size: 14px;
                    font-weight: 600;
                }

                .text-link svg { width: 16px; height: 16px; }

                .text-link:hover { color: var(--brand-dark); }
            `}</style>
        </section>
    );
}
