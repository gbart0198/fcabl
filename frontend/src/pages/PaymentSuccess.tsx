import { A } from '@solidjs/router';
import type { Component } from 'solid-js';
import Button from '@/components/ui/Button';

const PaymentSuccess: Component = () => {
  return (
    <div class="min-h-screen py-10 sm:py-16">
      <div class="container mx-auto px-4 max-w-3xl">
        <div
          style="position: relative; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); border-radius: 16px; overflow: hidden; padding: 2rem; text-align: center;"
        >
          <div
            style="position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, #d4b93f, #b4992f);"
          />

          <div
            style="width: 4rem; height: 4rem; margin: 0 auto 1rem; background: linear-gradient(135deg, #d4b93f, #b4992f); border-radius: 50%; display: flex; align-items: center; justify-content: center;"
          >
            <svg
              style="width: 2rem; height: 2rem; color: #0d1b2e;"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>

          <h1
            style="font-family: 'Barlow Condensed', sans-serif; font-size: clamp(2rem, 5vw, 2.75rem); font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #ffffff; margin-bottom: 0.75rem;"
          >
            Payment Successful
          </h1>

          <p style="color: rgba(255,255,255,0.72); font-size: 1rem; line-height: 1.6; margin-bottom: 1.5rem;">
            Your payment was completed successfully. Your remaining fees will be updated shortly.
          </p>

          <A href="/profile">
            <Button variant="secondary">Return to Profile</Button>
          </A>
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccess;
