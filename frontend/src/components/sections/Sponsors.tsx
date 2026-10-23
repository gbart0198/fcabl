import { A } from '@solidjs/router';

export default function Sponsors() {
    return (
        <section class="section">
            <div class="app-container">
                <div class="sponsor-card">
                    <div>
                        <div class="eyebrow" style="color: rgba(255,255,255,0.55);">Sponsorship</div>
                        <h2 class="display-md" style="color: #fff; margin: 8px 0 8px;">
                            Put your brand courtside.
                        </h2>
                        <p>
                            Reach a local audience that shows up every week. We are currently accepting
                            sponsors for the upcoming season.
                        </p>
                    </div>
                    <A href="/sponsors" class="btn btn-inverse">
                        Sponsorship details
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                    </A>
                </div>

                <div class="support-card">
                    <div>
                        <div class="eyebrow">Questions</div>
                        <h2>Have questions?</h2>
                        <p>
                            Reach out to the league at{' '}
                            <a href="mailto:support@fcabl.com">support@fcabl.com</a>. We're happy to help.
                        </p>
                    </div>
                    <a class="btn btn-secondary" href="mailto:support@fcabl.com">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <rect x="3" y="5" width="18" height="14" rx="2" />
                            <path d="m3 7 9 6 9-6" />
                        </svg>
                        Email support
                    </a>
                </div>
            </div>

            <style>{`
                .sponsor-card {
                    display: flex;
                    flex-direction: column;
                    gap: 24px;
                    padding: 28px 24px;
                    border-radius: var(--radius-xl);
                    background:
                        radial-gradient(500px 260px at 90% 10%, rgba(22, 87, 214, 0.4), transparent 70%),
                        var(--ink-900);
                    border: 1px solid rgba(255, 255, 255, 0.08);
                }

                @media (min-width: 768px) {
                    .sponsor-card {
                        flex-direction: row;
                        align-items: center;
                        justify-content: space-between;
                        gap: 48px;
                        padding: 40px;
                    }
                }

                .sponsor-card h2 { max-width: 420px; }

                .sponsor-card p {
                    margin: 0;
                    max-width: 480px;
                    color: rgba(255, 255, 255, 0.62);
                    font-size: 14.5px;
                    line-height: 1.65;
                }

                .sponsor-card .btn {
                    flex-shrink: 0;
                    align-self: flex-start;
                }

                @media (min-width: 768px) {
                    .sponsor-card .btn { align-self: center; }
                }

                .support-card {
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                    margin-top: 16px;
                    padding: 22px 24px;
                    background: var(--surface);
                    border: 1px solid var(--line);
                    border-radius: var(--radius-xl);
                }

                @media (min-width: 768px) {
                    .support-card {
                        flex-direction: row;
                        align-items: center;
                        justify-content: space-between;
                        gap: 32px;
                        padding: 24px 32px;
                    }
                }

                .support-card h2 {
                    margin: 6px 0 0;
                    font-family: 'Inter Tight', sans-serif;
                    font-size: clamp(1.2rem, 2.4vw, 1.5rem);
                    font-weight: 600;
                    letter-spacing: -0.025em;
                    color: var(--ink);
                }

                .support-card p {
                    margin: 6px 0 0;
                    color: var(--ink-3);
                    font-size: 14px;
                    line-height: 1.6;
                }

                .support-card p a {
                    color: var(--brand);
                    font-weight: 600;
                    text-decoration: underline;
                    text-underline-offset: 2px;
                }

                .support-card .btn {
                    flex-shrink: 0;
                    align-self: flex-start;
                }

                @media (min-width: 768px) {
                    .support-card .btn { align-self: center; }
                }
            `}</style>
        </section>
    );
}
