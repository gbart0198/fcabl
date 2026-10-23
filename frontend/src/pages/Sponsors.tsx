import { A } from '@solidjs/router';
import type { Component } from 'solid-js';
import PageHeader from '@/components/ui/PageHeader';

const sponsorBenefits = [
  'Your branding on our banner, displayed in the gym during games and featured on our socials.',
  'Your branding on our social channels, including Facebook and Instagram.',
  'Your branding in the sponsors section on our landing page.',
];

const Sponsors: Component = () => {
  return (
    <div class="page">
      <div class="app-container page-medium">
        <PageHeader
          eyebrow="Partner with FCABL"
          title="Sponsor the league"
          description="Sponsorships help us grow the league while putting your brand in front of players, families, and the local community throughout the season."
        />

        <div class="sponsor-page-grid">
          <section class="card card-pad">
            <div class="eyebrow">What's included</div>
            <h2 class="sponsor-page-title">Your brand, courtside.</h2>
            <ul class="sponsor-benefits">
              {sponsorBenefits.map((benefit) => (
                <li>
                  <span class="sponsor-check" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                      <path d="m5 13 4 4L19 7" />
                    </svg>
                  </span>
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </section>

          <section class="card card-pad sponsor-contact-card">
            <div class="eyebrow">Get in touch</div>
            <h2 class="sponsor-page-title">Let's talk.</h2>
            <p class="muted" style="margin: 0 0 16px; font-size: 13.5px; line-height: 1.65;">
              Interested in sponsoring FCABL? Reach out and we'll follow up with the current
              sponsorship details.
            </p>
            <a class="btn btn-primary btn-block" href="mailto:support@fcabl.com">
              support@fcabl.com
            </a>
            <p class="muted" style="margin: 12px 0 0; font-size: 12px; line-height: 1.6;">
              We're happy to discuss options that align with your brand and our league.
            </p>
          </section>
        </div>

        <A href="/" class="back-link">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M19 12H5M11 18l-6-6 6-6" />
          </svg>
          Back to home
        </A>
      </div>

      <style>{`
        .sponsor-page-grid {
          display: grid;
          gap: 14px;
        }

        @media (min-width: 820px) {
          .sponsor-page-grid {
            grid-template-columns: minmax(0, 1.25fr) minmax(300px, 0.75fr);
            gap: 16px;
          }
        }

        .sponsor-page-title {
          margin: 6px 0 16px;
          font-size: 21px;
        }

        .sponsor-benefits {
          display: grid;
          gap: 14px;
          margin: 0;
          padding: 0;
          list-style: none;
        }

        .sponsor-benefits li {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          color: var(--ink-2);
          font-size: 14px;
          line-height: 1.6;
        }

        .sponsor-check {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 20px;
          height: 20px;
          flex-shrink: 0;
          margin-top: 1px;
          border-radius: 999px;
          background: var(--success-soft);
          color: var(--success);
        }

        .sponsor-check svg { width: 12px; height: 12px; }

        .sponsor-contact-card {
          background: var(--surface-2);
          border-color: transparent;
        }

        .back-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin-top: 22px;
          color: var(--ink-3);
          font-size: 13px;
          font-weight: 500;
        }

        .back-link svg { width: 15px; height: 15px; }
        .back-link:hover { color: var(--ink); }
      `}</style>
    </div>
  );
};

export default Sponsors;
