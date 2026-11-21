const items = [
    {
        label: 'Game night',
        value: 'Wednesday nights',
        detail: 'At the community gym.',
    },
    {
        label: 'Season',
        value: 'August – October',
        detail: 'Regular season and playoffs.',
    },
    {
        label: 'Where',
        value: 'Lancaster, Ohio',
        detail: 'Fairfield County.',
    },
];

export default function LeagueInformation() {
    return (
        <section class="league-info">
            <div class="app-container">
                <div class="league-info-head">
                    <div>
                        <h2 class="display-md" style="margin: 0;">League details</h2>
                    </div>
                    <p class="muted">
                        Open to adults of all skill levels. Bring a team or join as an individual.
                    </p>
                </div>

                <div class="league-info-grid">
                    {items.map((item) => (
                        <div class="league-info-card">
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
