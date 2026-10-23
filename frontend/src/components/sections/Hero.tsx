import { A } from '@solidjs/router';
import HeroCarousel from './HeroCarousel';

export default function Hero() {
    return (
        <section class="home-hero">
            <div class="app-container hero-grid">
                <div class="hero-copy">
                    <h1 class="display-lg hero-title">
                        Fairfield County Adult Basketball League
                    </h1>
                    <p class="hero-lede">
                        An open, community league in Lancaster, Ohio. Our mission is to provide a
                        fun, competitive, and inclusive environment for adult players of all skill
                        levels.
                    </p>

                    <div class="hero-actions">
                        <A href="/schedule" class="btn btn-accent btn-lg">
                            View schedule
                        </A>
                        <A href="/teams" class="btn btn-lg hero-secondary-btn">
                            See standings
                        </A>
                    </div>

                    <dl class="hero-stats">
                        <div>
                            <dt>Game night</dt>
                            <dd>Wednesday nights</dd>
                        </div>
                        <div>
                            <dt>Season</dt>
                            <dd>Aug – Oct</dd>
                        </div>
                    </dl>
                </div>

                <div class="hero-media">
                    <HeroCarousel />
                </div>
            </div>

            <style>{`
                .home-hero {
                    position: relative;
                    overflow: hidden;
                    background: var(--ink-900);
                    color: #fff;
                    padding: 36px 0 40px;
                    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
                }

                .home-hero::after {
                    content: "";
                    position: absolute;
                    inset: 0;
                    background:
                        radial-gradient(600px 320px at 85% 0%, rgba(22, 87, 214, 0.28), transparent 70%),
                        radial-gradient(500px 280px at 10% 100%, rgba(232, 150, 46, 0.10), transparent 70%);
                    pointer-events: none;
                }

                .hero-grid {
                    position: relative;
                    z-index: 1;
                    display: grid;
                    gap: 28px;
                }

                @media (min-width: 900px) {
                    .home-hero { padding: 68px 0 76px; }
                    .hero-grid {
                        grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
                        align-items: center;
                        gap: 56px;
                    }
                }

                @media (max-width: 899px) {
                    .hero-grid { gap: 0; }
                    .hero-copy { display: contents; }
                    .hero-title { order: 1; }
                    .hero-lede { order: 2; }
                    .hero-actions { order: 3; }
                    .hero-media { order: 4; margin-top: 28px; }
                    .hero-stats { order: 5; margin-top: 32px; }
                }

                .hero-title {
                    margin: 0;
                    color: #fff;
                    max-width: 640px;
                }

                .hero-lede {
                    margin: 16px 0 0;
                    max-width: 480px;
                    color: rgba(255, 255, 255, 0.68);
                    font-size: 16px;
                    line-height: 1.65;
                }

                @media (min-width: 768px) {
                    .hero-lede { font-size: 18px; }
                }

                .hero-actions {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 10px;
                    margin-top: 24px;
                }

                .hero-secondary-btn {
                    background: rgba(255, 255, 255, 0.08);
                    border-color: rgba(255, 255, 255, 0.18);
                    color: #fff;
                }

                .hero-secondary-btn:hover {
                    background: rgba(255, 255, 255, 0.14);
                }

                .hero-stats {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 12px;
                    max-width: 360px;
                    margin: 32px 0 0;
                    padding-top: 20px;
                    border-top: 1px solid rgba(255, 255, 255, 0.1);
                }

                .hero-stats dt {
                    font-size: 10px;
                    font-weight: 600;
                    letter-spacing: 0.08em;
                    text-transform: uppercase;
                    color: rgba(255, 255, 255, 0.42);
                }

                .hero-stats dd {
                    margin: 4px 0 0;
                    color: #fff;
                    font-size: 13px;
                    font-weight: 600;
                    letter-spacing: -0.01em;
                }

                .hero-media {
                    position: relative;
                    border-radius: 18px;
                    overflow: hidden;
                    border: 1px solid rgba(255, 255, 255, 0.12);
                    background: #0f1728;
                    aspect-ratio: 16 / 11;
                }

                @media (min-width: 900px) {
                    .hero-media { aspect-ratio: 4 / 3.4; }
                }

                @media (max-width: 480px) {
                    .hero-stats { gap: 8px; }
                    .hero-stats dd { font-size: 12px; }
                }
            `}</style>
        </section>
    );
}
