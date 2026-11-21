import { A } from '@solidjs/router';
import type { Component } from 'solid-js';
import PageHeader from '@/components/ui/PageHeader';

const Support: Component = () => {
  return (
    <div class="page">
      <div class="app-container page-narrow">
        <PageHeader
          title="Support"
          description="Email the league about registration, payments or your account."
        />

        <div class="support-grid">
          <section class="card card-pad">
            <h2 class="support-title">support@fcabl.com</h2>
            <a class="btn btn-primary btn-block" href="mailto:support@fcabl.com">
              Email support
            </a>
          </section>

          <section class="card card-pad">
            <h2 class="support-title">What to include</h2>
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


        .support-title {
          margin: 0 0 16px;
          font-size: 21px;
          overflow-wrap: anywhere;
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
