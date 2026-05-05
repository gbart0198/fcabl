import { A } from '@solidjs/router';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      style="background: #060e1a; border-top: 1px solid rgba(255,255,255,0.07);"
      class="text-white py-8 mt-auto"
    >
      <div class="max-w-6xl mx-auto px-4 text-center">
        <p
          style="font-family: 'Barlow Condensed', sans-serif; font-size: 1.1rem; font-weight: 700; letter-spacing: 0.1em; color: rgba(255,255,255,0.8);"
          class="mb-1 uppercase"
        >
          Fairfield County Adult Basketball League
        </p>
        <div class="mb-2">
          <A
            href="/support"
            style="color: #d4b93f; font-size: 0.95rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase;"
          >
            Contact Us
          </A>
        </div>
        <div class="mb-2">
          <A
            href="/sponsors"
            style="color: #d4b93f; font-size: 0.95rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase;"
          >
            Sponsors
          </A>
        </div>
        <div class="mb-3">
          <A
            href="/bylaws"
            style="color: rgba(255,255,255,0.65); font-size: 0.85rem; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; margin-right: 1rem;"
          >
            Bylaws
          </A>
          <A
            href="/privacy-policy"
            style="color: rgba(255,255,255,0.65); font-size: 0.85rem; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase;"
          >
            Privacy Policy
          </A>
        </div>
        <p style="color: rgba(255,255,255,0.3); font-size: 0.8rem;">
          {currentYear} FCABL. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
