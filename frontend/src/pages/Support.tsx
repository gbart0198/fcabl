import { A } from '@solidjs/router';
import type { Component } from 'solid-js';
import PageHeader from '@/components/ui/PageHeader';

const Support: Component = () => {
  return (
    <div class="page">
      <div class="app-container page-narrow">
        <PageHeader
          eyebrow="Contact FCABL"
          title="Support"
          description="Issues with registration, payments, or your account? Send us a note and we'll help you sort it out."
        />

        <div class="support-grid">
          <section class="card card-pad">
            <div class="support-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-10 7L2 7" />
              </svg>
            </div>
            <div class="eyebrow">Email support</div>
            <h2 class="support-title">support@fcabl.com</h2>
            <p class="muted support-copy">
              This is the fastest way to reach the league. We monitor it during the week and around game night.
            </p>
            <a class="btn btn-primary btn-block" href="mailto:support@fcabl.com">
              Email support
            </a>
          </section>

          <section class="card card-pad">
            <div class="eyebrow">Help us help you</div>
            <h2 class="support-title" style="margin-top: 6px;">What to include</h2>
            <ul class="support-list">
              <li>A short description of the issue.</li>
              <li>The page you were on when it happened.</li>
              <li>The email address on your account.</li>
              <li>Any error message you saw.</li>
            </ul>
            <div class="divider" style="margin: 20px 0;" />
            <p class="muted" style="margin: 0; font-size: 13px; line-height: 1.6;">
              Please don't send passwords or full payment details by email.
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
        .support-grid {
          display: grid;
          gap: 14px;
        }

        @media (min-width: 720px) {
          .support-grid { grid-template-columns: 1.1fr 0.9fr; gap: 16px; }
        }

        .support-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 42px;
          height: 42px;
          margin-bottom: 16px;
          border-radius: 11px;
          background: var(--brand-soft);
          color: var(--brand);
        }

        .support-icon svg { width: 20px; height: 20px; }

        .support-title {
          margin: 6px 0 8px;
          font-size: 21px;
          overflow-wrap: anywhere;
        }

        .support-copy {
          margin: 0 0 20px;
          font-size: 13.5px;
          line-height: 1.6;
        }

        .support-list {
          margin: 14px 0 0;
          padding-left: 18px;
          color: var(--ink-2);
          font-size: 13.5px;
          line-height: 1.7;
        }

        .support-list li { margin-bottom: 6px; }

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

export default Support;
