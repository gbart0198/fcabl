import { A } from '@solidjs/router';
import type { Component } from 'solid-js';
import Button from '@/components/ui/Button';

const PaymentError: Component = () => {
  return (
    <div class="min-h-screen py-10 sm:py-16">
      <div class="container mx-auto px-4 max-w-3xl">
        <div
          style="position: relative; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); border-radius: 16px; overflow: hidden; padding: 2rem; text-align: center;"
        >
          <div
            style="position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, #ef4444, #dc2626);"
          />

          <div
            style="width: 4rem; height: 4rem; margin: 0 auto 1rem; background: rgba(239,68,68,0.12); border-radius: 50%; display: flex; align-items: center; justify-content: center;"
          >
            <svg
              style="width: 2rem; height: 2rem; color: #f87171;"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 8v4m0 4h.01M5.07 19h13.86c1.54 0 2.5-1.67 1.73-3L13.73 4c-.77-1.33-2.69-1.33-3.46 0L3.34 16c-.77 1.33.19 3 1.73 3z"
              />
            </svg>
          </div>

          <h1
            style="font-family: 'Barlow Condensed', sans-serif; font-size: clamp(2rem, 5vw, 2.75rem); font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #ffffff; margin-bottom: 0.75rem;"
          >
            Payment Not Completed
          </h1>

          <p style="color: #fca5a5; font-size: 1rem; line-height: 1.6; margin-bottom: 1.5rem;">
            Your transaction was not completed. Please return to your profile to try again.
          </p>

          <A href="/profile">
            <Button variant="secondary">Return to Profile</Button>
          </A>
        </div>
      </div>
    </div>
  );
};

export default PaymentError;
