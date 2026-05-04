import { A } from '@solidjs/router';
import type { Component } from 'solid-js';

const PrivacyPolicy: Component = () => {
  return (
    <>
      <style>{`
        .privacy-page {
          min-height: calc(100vh - 130px);
          display: flex;
          justify-content: center;
          padding: 3rem 1.5rem 4rem;
          font-family: 'DM Sans', system-ui, sans-serif;
        }

        .privacy-content {
          width: min(100%, 860px);
        }

        .privacy-header {
          padding-bottom: 1.4rem;
          margin-bottom: 1.75rem;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }

        .privacy-eyebrow {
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

        .privacy-title {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: clamp(2.4rem, 6vw, 4rem);
          font-weight: 800;
          line-height: 0.95;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          color: #ffffff;
          margin: 0;
        }

        .privacy-copy {
          margin-top: 0.9rem;
          max-width: 44rem;
          color: rgba(255, 255, 255, 0.72);
          font-size: 1.02rem;
          line-height: 1.75;
        }

        .privacy-main {
          display: grid;
          gap: 1.25rem;
        }

        .privacy-card {
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 18px;
          background: rgba(255, 255, 255, 0.04);
          padding: 1.35rem 1.4rem;
          box-shadow: 0 18px 44px rgba(2, 6, 23, 0.18);
        }

        .privacy-section-title {
          color: #ffffff;
          font-size: 1.05rem;
          font-weight: 800;
          letter-spacing: 0.02em;
          margin: 0 0 0.7rem;
        }

        .privacy-text {
          color: rgba(255, 255, 255, 0.74);
          font-size: 0.98rem;
          line-height: 1.75;
          margin: 0;
        }

        .privacy-list {
          margin: 0.75rem 0 0;
          padding-left: 1.2rem;
          color: rgba(255, 255, 255, 0.74);
          line-height: 1.75;
        }

        .privacy-link {
          color: #fef08a;
          text-decoration: none;
          font-weight: 700;
        }

        .privacy-actions {
          display: flex;
          align-items: center;
          gap: 0.9rem;
          padding-top: 0.35rem;
        }

        .privacy-home-link {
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
      `}</style>

      <div class="privacy-page">
        <div class="privacy-content">
          <div class="privacy-header">
            <div class="privacy-eyebrow">FCABL Legal</div>
            <h1 class="privacy-title">Privacy Policy</h1>
            <p class="privacy-copy">
              This Privacy Policy explains how Fairfield County Adult Basketball League uses personal information collected through this application.
            </p>
          </div>

          <div class="privacy-main">
            <section class="privacy-card">
              <h2 class="privacy-section-title">Who This Policy Applies To</h2>
              <p class="privacy-text">
                FCABL is a small United States-based basketball league application intended for users in Ohio. This application is not intended to target visitors outside of Ohio.
              </p>
            </section>

            <section class="privacy-card">
              <h2 class="privacy-section-title">Information We Collect</h2>
              <p class="privacy-text">We collect the following personal information from users:</p>
              <ul class="privacy-list">
                <li>Name</li>
                <li>Email address</li>
                <li>Phone number</li>
              </ul>
            </section>

            <section class="privacy-card">
              <h2 class="privacy-section-title">How We Use Information</h2>
              <p class="privacy-text">
                We use this information only to facilitate the basketball league, including account administration, league operations, communication about participation, and related support.
              </p>
            </section>

            <section class="privacy-card">
              <h2 class="privacy-section-title">Email Communications</h2>
              <p class="privacy-text">
                We use Resend as our email service provider to send operational emails related to the league and your account. We do not send marketing emails through this application.
              </p>
            </section>

            <section class="privacy-card">
              <h2 class="privacy-section-title">Account Deletion and Privacy Questions</h2>
              <p class="privacy-text">
                Users may request account deletion or ask questions or raise concerns about privacy by emailing{' '}
                <a class="privacy-link" href="mailto:support@fcabl.com">support@fcabl.com</a>.
              </p>
            </section>

            <div class="privacy-actions">
              <A class="privacy-home-link" href="/">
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

export default PrivacyPolicy;
