import { A } from '@solidjs/router';
import type { Component } from 'solid-js';
import PageHeader from '@/components/ui/PageHeader';

const sections = [
  { id: 'who', title: 'Who This Policy Applies To' },
  { id: 'collect', title: 'Information We Collect' },
  { id: 'use', title: 'How We Use Information' },
  { id: 'email', title: 'Email Communications' },
  { id: 'deletion', title: 'Account Deletion and Privacy Questions' },
];

const PrivacyPolicy: Component = () => {
  return (
    <div class="page">
      <div class="app-container">
        <PageHeader
          eyebrow="FCABL legal"
          title="Privacy policy"
          description="How Fairfield County Adult Basketball League uses personal information collected through this application."
        />

        <div class="legal-layout">
          <nav class="legal-toc" aria-label="On this page">
            <div class="eyebrow" style="margin-bottom: 8px;">On this page</div>
            {sections.map((section) => (
              <a href={`#${section.id}`}>{section.title}</a>
            ))}
          </nav>

          <div class="legal-doc">
            <section class="legal-card" id="who">
              <h2>Who this policy applies to</h2>
              <p class="prose-fcabl" style="margin: 0;">
                FCABL is a small United States-based basketball league application intended for users
                in Ohio. This application is not intended to target visitors outside of Ohio.
              </p>
            </section>

            <section class="legal-card" id="collect">
              <h2>Information we collect</h2>
              <p class="prose-fcabl" style="margin: 0 0 8px;">We collect the following personal information from users:</p>
              <ul class="prose-fcabl" style="margin: 0; padding-left: 18px;">
                <li>Name</li>
                <li>Email address</li>
                <li>Phone number</li>
              </ul>
            </section>

            <section class="legal-card" id="use">
              <h2>How we use information</h2>
              <p class="prose-fcabl" style="margin: 0;">
                We use this information only to facilitate the basketball league, including account
                administration, league operations, communication about participation, and related support.
              </p>
            </section>

            <section class="legal-card" id="email">
              <h2>Email communications</h2>
              <p class="prose-fcabl" style="margin: 0;">
                We use Resend as our email service provider to send operational emails related to the
                league and your account. We do not send marketing emails through this application.
              </p>
            </section>

            <section class="legal-card" id="deletion">
              <h2>Account deletion and privacy questions</h2>
              <p class="prose-fcabl" style="margin: 0;">
                Users may request account deletion or ask questions or raise concerns about privacy by
                emailing <a href="mailto:support@fcabl.com">support@fcabl.com</a>.
              </p>
            </section>

            <A href="/" class="back-link">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M19 12H5M11 18l-6-6 6-6" />
              </svg>
              Back to home
            </A>
          </div>
        </div>
      </div>

      <style>{`
        .legal-doc {
          display: flex;
          flex-direction: column;
          gap: 12px;
          min-width: 0;
        }

        .back-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin-top: 8px;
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

export default PrivacyPolicy;
