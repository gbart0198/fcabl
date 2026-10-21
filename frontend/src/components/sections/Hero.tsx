import { A } from '@solidjs/router';
import heroImage from '../../../assets/1_highlight2025.jpg';

export default function Hero() {
    return (
        <section class="home-hero">
            <div class="app-container hero-grid">
                <div class="hero-copy">
                    <div class="hero-eyebrow">Lancaster, Ohio · Est. 2024</div>
                    <h1 class="display-xl hero-title">
                        Adult basketball,<br class="hero-break" /> played right.
                    </h1>
                    <p class="hero-lede">
                        A competitive, inclusive league for players of every level. Wednesday nights,
                        good runs, and a community that shows up.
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
                            <dd>Wed · 6–8 PM</dd>
                        </div>
                        <div>
                            <dt>Season</dt>
                            <dd>Aug – Oct</dd>
                        </div>
                        <div>
                            <dt>Format</dt>
                            <dd>5-on-5</dd>
                        </div>
                    </dl>
                </div>

                <div class="hero-media">
                    <img
                        src={heroImage}
                        alt="Players competing during an FCABL game"
                        loading="eager"
                    />
                    <div class="hero-media-caption">
                        <span class="chip chip-accent">2025 season</span>
                        <p>Real games. Real community.</p>
                    </div>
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

                .hero-eyebrow {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    padding: 6px 10px;
                    border-radius: 999px;
                    border: 1px solid rgba(255, 255, 255, 0.14);
                    background: rgba(255, 255, 255, 0.06);
                    color: rgba(255, 255, 255, 0.78);
                    font-size: 11px;
                    font-weight: 600;
                    letter-spacing: 0.08em;
                    text-transform: uppercase;
                }

                .hero-title {
                    margin: 16px 0 0;
                    color: #fff;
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
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 12px;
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

                .hero-media img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    display: block;
                }

                .hero-media-caption {
                    position: absolute;
                    left: 12px;
                    right: 12px;
                    bottom: 12px;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 8px 10px;
                    border-radius: 10px;
                    background: rgba(11, 18, 32, 0.72);
                    backdrop-filter: blur(10px);
                    -webkit-backdrop-filter: blur(10px);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                }

                .hero-media-caption p {
                    margin: 0;
                    font-size: 12px;
                    font-weight: 500;
                    color: rgba(255, 255, 255, 0.86);
                }

                @media (max-width: 480px) {
                    .hero-break { display: none; }
                    .hero-stats { gap: 8px; }
                    .hero-stats dd { font-size: 12px; }
                }
            `}</style>
        </section>
    );
}
