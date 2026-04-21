import { A } from '@solidjs/router';
import type { Component } from 'solid-js';

const Support: Component = () => {
  return (
    <>
      <style>{`
        .support-page {
          min-height: calc(100vh - 130px);
          display: flex;
          justify-content: center;
          padding: 3rem 1.5rem 4rem;
          font-family: 'DM Sans', system-ui, sans-serif;
        }

        .support-content {
          width: min(100%, 860px);
        }

        .support-header {
          display: flex;
          align-items: flex-start;
          gap: 1.5rem;
          padding-bottom: 1.4rem;
          margin-bottom: 1.75rem;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }

        .support-eyebrow {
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

        .support-title {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: clamp(2.4rem, 6vw, 4rem);
          font-weight: 800;
          line-height: 0.95;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          color: #ffffff;
          margin: 0;
        }

        .support-copy {
          margin-top: 0.9rem;
          max-width: 42rem;
          color: rgba(255, 255, 255, 0.72);
          font-size: 1.02rem;
          line-height: 1.75;
        }

        .support-main {
          display: grid;
          gap: 1.5rem;
        }

        .support-contact-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          padding: 1rem 0;
        }

        .support-contact-label {
          color: rgba(255, 255, 255, 0.48);
          font-size: 0.78rem;
          font-weight: 800;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          margin-bottom: 0.35rem;
        }

        .support-contact-value {
          color: #ffffff;
          font-size: 1.1rem;
          font-weight: 700;
        }

        .support-email-link {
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
          white-space: nowrap;
        }

        .support-note {
          color: rgba(255, 255, 255, 0.52);
          font-size: 0.95rem;
          line-height: 1.7;
          max-width: 38rem;
        }

        .support-actions {
          display: flex;
          align-items: center;
          gap: 0.9rem;
          padding-top: 0.25rem;
        }

        .support-home-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.55rem;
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

        @media (max-width: 720px) {
          .support-header {
            flex-direction: column;
          }

          .support-contact-row {
            flex-direction: column;
            align-items: flex-start;
          }

          .support-email-link {
            width: 100%;
          }
        }
      `}</style>

      <div class="support-page">
        <div class="support-content">
          <div class="support-header">
            <div>
              <div class="support-eyebrow">Contact FCABL</div>

              <h1 class="support-title">Support</h1>

              <p class="support-copy">
                If you experience any issues with the site, registration, payments, or your account, please contact us and our team will help you out.
              </p>
            </div>
          </div>

          <div class="support-main">
            <div class="support-contact-row">
              <div>
                <div class="support-contact-label">Email Support</div>
                <div class="support-contact-value">support@fcabl.com</div>
              </div>

              <a class="support-email-link" href="mailto:support@fcabl.com">
                Email Us
              </a>
            </div>

            <p class="support-note">
              Include a short description of the issue, what page you were on, and any relevant account details so we can respond as quickly as possible.
            </p>

            <div class="support-actions">
              <A class="support-home-link" href="/">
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
        </div>
      </div>
    </>
  );
};

export default Support;
