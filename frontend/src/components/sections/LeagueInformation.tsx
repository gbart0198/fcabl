const items = [
    {
        label: 'Game night',
        value: 'Wednesdays, 6–8 PM',
        detail: 'Two games a night at the community gym.',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
        ),
    },
    {
        label: 'Season',
        value: 'August – October',
        detail: 'Regular season, playoffs, and a championship run.',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M8 21h8M12 17v4M7 4h10v6a5 5 0 0 1-10 0V4Z" />
                <path d="M7 6H4a1 1 0 0 0-1 1c0 3 2 5 4 5M17 6h3a1 1 0 0 1 1 1c0 3-2 5-4 5" />
            </svg>
        ),
    },
    {
        label: 'Where',
        value: 'Lancaster, Ohio',
        detail: 'Fairfield County community basketball.',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 10c0 7-9 12-9 12S3 17 3 10a9 9 0 0 1 18 0Z" />
                <circle cx="12" cy="10" r="3" />
            </svg>
        ),
    },
];

export default function LeagueInformation() {
    return (
        <section class="league-info">
            <div class="app-container">
                <div class="league-info-head">
                    <div>
                        <div class="eyebrow">League information</div>
                        <h2 class="display-md" style="margin: 8px 0 0;">Everything you need for game night.</h2>
                    </div>
                    <p class="muted">
                        Open to adults of all skill levels. Bring a team or join one — the league handles the rest.
                    </p>
                </div>

                <div class="league-info-grid">
                    {items.map((item) => (
                        <div class="league-info-card">
                            <div class="league-info-icon">{item.icon}</div>
                            <div class="eyebrow">{item.label}</div>
                            <div class="league-info-value">{item.value}</div>
                            <p>{item.detail}</p>
                        </div>
                    ))}
                </div>
            </div>

            <style>{`
                .league-info {
                    padding: 8px 0 40px;
                }

                @media (min-width: 768px) {
                    .league-info { padding-bottom: 64px; }
                }

                .league-info-head {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    margin-bottom: 24px;
                }

                .league-info-head p {
                    margin: 0;
                    max-width: 420px;
                    font-size: 14px;
                    line-height: 1.6;
                }

                @media (min-width: 768px) {
                    .league-info-head {
                        flex-direction: row;
                        align-items: flex-end;
                        justify-content: space-between;
                        gap: 40px;
                        margin-bottom: 28px;
                    }
                }

                .league-info-grid {
                    display: grid;
                    gap: 12px;
                }

                @media (min-width: 768px) {
                    .league-info-grid {
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                        gap: 16px;
                    }
                }

                .league-info-card {
                    padding: 20px;
                    border: 1px solid var(--line);
                    border-radius: var(--radius-lg);
                    background: var(--surface);
                    box-shadow: var(--shadow-sm);
                }

                .league-info-icon {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 40px;
                    height: 40px;
                    margin-bottom: 16px;
                    border-radius: 10px;
                    background: var(--brand-soft);
                    color: var(--brand);
                }

                .league-info-icon svg { width: 20px; height: 20px; }

                .league-info-value {
                    margin-top: 6px;
                    font-family: 'Inter Tight', sans-serif;
                    font-size: 20px;
                    font-weight: 600;
                    letter-spacing: -0.02em;
                }

                .league-info-card p {
                    margin: 6px 0 0;
                    font-size: 13.5px;
                    line-height: 1.55;
                    color: var(--ink-3);
                }
            `}</style>
        </section>
    );
}
