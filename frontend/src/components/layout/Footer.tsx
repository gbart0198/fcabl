import { A } from '@solidjs/router';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer class="site-footer">
      <div class="app-container">
        <div class="footer-grid">
          <div class="footer-brand">
            <div class="footer-wordmark">FCABL</div>
            <p>
              Fairfield County Adult Basketball League. Community basketball in Lancaster, Ohio.
            </p>
          </div>

          <div class="footer-col">
            <div class="footer-heading">League</div>
            <A href="/schedule">Schedule &amp; results</A>
            <A href="/teams">Standings</A>
            <A href="/bylaws">Bylaws</A>
          </div>

          <div class="footer-col">
            <div class="footer-heading">Get involved</div>
            <A href="/support">Support</A>
            <A href="/sponsors">Sponsorship</A>
            <A href="/privacy-policy">Privacy</A>
          </div>

          <div class="footer-col footer-meta">
            <div class="footer-heading">Game night</div>
            <span>Wednesdays, 6–8 PM</span>
            <span>Lancaster, Ohio</span>
          </div>
        </div>

        <div class="footer-bottom">
          <span>© {currentYear} FCABL. All rights reserved.</span>
          <span>Built for the Fairfield County community.</span>
        </div>
      </div>

      <style>{`
        .site-footer {
          background: var(--surface);
          border-top: 1px solid var(--line);
          padding: 40px 0 calc(28px + env(safe-area-inset-bottom, 0));
          margin-top: 40px;
        }

        @media (min-width: 768px) {
          .site-footer { padding: 56px 0 28px; margin-top: 72px; }
        }

        .footer-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 28px 24px;
        }

        .footer-brand { grid-column: 1 / -1; }

        @media (min-width: 768px) {
          .footer-grid {
            grid-template-columns: 1.6fr 1fr 1fr 1fr;
            gap: 32px;
          }
          .footer-brand { grid-column: auto; }
        }

        .footer-wordmark {
          font-family: 'Inter Tight', sans-serif;
          font-size: 20px;
          font-weight: 700;
          letter-spacing: 0.02em;
          color: var(--ink);
          margin-bottom: 8px;
        }

        .footer-brand p {
          margin: 0;
          max-width: 300px;
          font-size: 13px;
          line-height: 1.6;
          color: var(--ink-3);
        }

        .footer-heading {
          margin-bottom: 10px;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--ink-4);
        }

        .footer-col {
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-size: 14px;
          color: var(--ink-2);
        }

        .footer-col a {
          width: fit-content;
          color: var(--ink-2);
          transition: color 150ms ease;
        }

        .footer-col a:hover { color: var(--brand); }

        .footer-meta { color: var(--ink-2); }

        .footer-bottom {
          display: flex;
          flex-direction: column;
          gap: 4px;
          margin-top: 32px;
          padding-top: 20px;
          border-top: 1px solid var(--line);
          font-size: 12px;
          color: var(--ink-3);
        }

        @media (min-width: 768px) {
          .footer-bottom {
            flex-direction: row;
            justify-content: space-between;
            align-items: center;
          }
        }
      `}</style>
    </footer>
  );
}
