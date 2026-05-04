import { A } from '@solidjs/router';
import type { Component } from 'solid-js';

const sponsorBenefits = [
    'Your branding on our banner, displayed in the gym during games and featured on our socials.',
    'Your branding on our social channels, including Facebook and Instagram.',
    'Your branding in the sponsors section on our landing page.',
];

const Sponsors: Component = () => {
    return (
        <>
            <style>{`
                .sponsors-page {
                    min-height: calc(100vh - 130px);
                    display: flex;
                    justify-content: center;
                    padding: 3rem 1.5rem 4rem;
                    font-family: 'DM Sans', system-ui, sans-serif;
                }

                .sponsors-content {
                    width: min(100%, 960px);
                }

                .sponsors-hero {
                    display: grid;
                    gap: 1.5rem;
                    padding-bottom: 2rem;
                    margin-bottom: 2rem;
                    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
                }

                .sponsors-eyebrow {
                    display: inline-flex;
                    align-items: center;
                    gap: 0.55rem;
                    color: rgba(212, 185, 63, 0.9);
                    font-size: 0.8rem;
                    font-weight: 800;
                    letter-spacing: 0.14em;
                    text-transform: uppercase;
                    margin-bottom: 0.85rem;
                }

                .sponsors-title {
                    font-family: 'Barlow Condensed', sans-serif;
                    font-size: clamp(2.6rem, 6vw, 4.4rem);
                    font-weight: 800;
                    line-height: 0.95;
                    letter-spacing: 0.05em;
                    text-transform: uppercase;
                    color: #ffffff;
                    margin: 0;
                }

                .sponsors-copy {
                    max-width: 44rem;
                    color: rgba(255, 255, 255, 0.74);
                    font-size: 1.05rem;
                    line-height: 1.8;
                }

                .sponsors-grid {
                    display: grid;
                    grid-template-columns: minmax(0, 1.3fr) minmax(280px, 0.9fr);
                    gap: 1.5rem;
                }

                .sponsors-card {
                    border: 1px solid rgba(255, 255, 255, 0.08);
                    border-radius: 20px;
                    background: linear-gradient(180deg, rgba(255,255,255,0.05), rgba(255,255,255,0.025));
                    box-shadow: 0 20px 48px rgba(2, 6, 23, 0.24);
                    overflow: hidden;
                }

                .sponsors-card-header {
                    padding: 1.25rem 1.4rem;
                    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
                    background: rgba(255, 255, 255, 0.03);
                }

                .sponsors-card-title {
                    margin: 0;
                    color: #ffffff;
                    font-size: 1.1rem;
                    font-weight: 800;
                    letter-spacing: 0.04em;
                    text-transform: uppercase;
                }

                .sponsors-card-body {
                    padding: 1.5rem 1.4rem;
                }

                .sponsors-list {
                    display: grid;
                    gap: 1rem;
                    margin: 0;
                    padding: 0;
                    list-style: none;
                }

                .sponsors-list li {
                    display: flex;
                    align-items: flex-start;
                    gap: 0.9rem;
                    color: rgba(255, 255, 255, 0.74);
                    line-height: 1.75;
                }

                .sponsors-bullet {
                    flex: 0 0 auto;
                    width: 0.7rem;
                    height: 0.7rem;
                    margin-top: 0.45rem;
                    border-radius: 999px;
                    background: linear-gradient(135deg, #fef08a, #d4b93f);
                    box-shadow: 0 0 0 6px rgba(212, 185, 63, 0.12);
                }

                .sponsors-contact-copy {
                    color: rgba(255, 255, 255, 0.7);
                    line-height: 1.75;
                    margin: 0 0 1.25rem;
                }

                .sponsors-email-link {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    padding: 0.9rem 1.4rem;
                    border-radius: 999px;
                    border: 1px solid rgba(212, 185, 63, 0.35);
                    background: rgba(212, 185, 63, 0.08);
                    color: #fef08a;
                    font-weight: 700;
                    font-size: 1rem;
                    letter-spacing: 0.02em;
                    text-decoration: none;
                }

                .sponsors-contact-note {
                    margin-top: 1rem;
                    color: rgba(255, 255, 255, 0.52);
                    font-size: 0.95rem;
                    line-height: 1.7;
                }

                .sponsors-home-link {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 0.55rem;
                    margin-top: 1.5rem;
                    padding: 0.85rem 1.3rem;
                    border-radius: 999px;
                    border: 1px solid rgba(255, 255, 255, 0.14);
                    background: rgba(255, 255, 255, 0.06);
                    color: rgba(255, 255, 255, 0.9);
                    font-size: 0.95rem;
                    font-weight: 700;
                    text-decoration: none;
                    box-shadow: 0 10px 24px rgba(2, 6, 23, 0.22);
                }

                @media (max-width: 820px) {
                    .sponsors-grid {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>

            <div class="sponsors-page">
                <div class="sponsors-content">
                    <div class="sponsors-hero">
                        <div>
                            <div class="sponsors-eyebrow">Partner With FCABL</div>

                            <h1 class="sponsors-title">Sponsor The League</h1>

                            <p class="sponsors-copy">
                                FCABL sponsorships help us grow the league while putting your brand in front of our players,
                                families, and local community throughout the season.
                            </p>
                        </div>
                    </div>

                    <div class="sponsors-grid">
                        <section class="sponsors-card">
                            <div class="sponsors-card-header">
                                <h2 class="sponsors-card-title">Sponsorship Includes</h2>
                            </div>

                            <div class="sponsors-card-body">
                                <ul class="sponsors-list">
                                    {sponsorBenefits.map((benefit) => (
                                        <li>
                                            <span class="sponsors-bullet" aria-hidden="true" />
                                            <span>{benefit}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </section>

                        <section class="sponsors-card">
                            <div class="sponsors-card-header">
                                <h2 class="sponsors-card-title">Get In Touch</h2>
                            </div>

                            <div class="sponsors-card-body">
                                <p class="sponsors-contact-copy">
                                    If you are interested in sponsoring FCABL, reach out and we will follow up with sponsorship details.
                                </p>

                                <a class="sponsors-email-link" href="mailto:support@fcabl.com">
                                    support@fcabl.com
                                </a>

                                <p class="sponsors-contact-note">
                                    We would be happy to discuss sponsorship opportunities that align with your brand and our league.
                                </p>
                            </div>
                        </section>
                    </div>

                    <A class="sponsors-home-link" href="/">
                        <svg
                            style="width: 1rem; height: 1rem;"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                stroke-width="2"
                                d="M15.75 19.5L8.25 12l7.5-7.5"
                            />
                        </svg>
                        Return Home
                    </A>
                </div>
            </div>
        </>
    );
};

export default Sponsors;
