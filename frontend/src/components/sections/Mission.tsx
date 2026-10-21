import { A } from '@solidjs/router';
import communityImage from '../../../assets/3_highlight2025.jpg';

export default function Mission() {
    return (
        <section class="section">
            <div class="app-container mission-grid">
                <div>
                    <div class="eyebrow">About the league</div>
                    <h2 class="display-lg" style="margin: 8px 0 0;">
                        A league built around the players.
                    </h2>
                    <div class="prose-fcabl" style="margin-top: 16px; font-size: 15.5px;">
                        <p>
                            The Fairfield County Adult Basketball League is an open, community league in
                            Lancaster, Ohio. Our mission is to provide a fun, competitive, and inclusive
                            environment for adult players of all skill levels.
                        </p>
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

                <div class="mission-media">
                    <img src={communityImage} alt="FCABL players huddling before tip-off" loading="lazy" />
                    <div class="mission-quote">
                        <p>“All skill levels. One community.”</p>
                        <span>FCABL</span>
                    </div>
                </div>
            </div>

            <style>{`
                .mission-grid {
                    display: grid;
                    gap: 28px;
                    align-items: center;
                }

                @media (min-width: 900px) {
                    .mission-grid {
                        grid-template-columns: minmax(0, 1fr) minmax(0, 0.85fr);
                        gap: 64px;
                    }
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

                .mission-media {
                    position: relative;
                    border-radius: 18px;
                    overflow: hidden;
                    border: 1px solid var(--line);
                    aspect-ratio: 4 / 3;
                    background: var(--surface-2);
                }

                .mission-media img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    display: block;
                }

                .mission-quote {
                    position: absolute;
                    left: 14px;
                    bottom: 14px;
                    right: 14px;
                    padding: 12px 14px;
                    border-radius: 12px;
                    background: rgba(255, 255, 255, 0.92);
                    backdrop-filter: blur(10px);
                    border: 1px solid rgba(255, 255, 255, 0.6);
                }

                .mission-quote p {
                    margin: 0;
                    font-family: 'Inter Tight', sans-serif;
                    font-size: 15px;
                    font-weight: 600;
                    letter-spacing: -0.015em;
                    color: var(--ink);
                }

                .mission-quote span {
                    display: block;
                    margin-top: 2px;
                    font-size: 10px;
                    font-weight: 600;
                    letter-spacing: 0.1em;
                    text-transform: uppercase;
                    color: var(--ink-3);
                }
            `}</style>
        </section>
    );
}
