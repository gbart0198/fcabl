import { A } from '@solidjs/router';
import type { Component } from 'solid-js';
import ResultPage from '@/components/ui/ResultPage';
import Button from '@/components/ui/Button';

const PaymentCancel: Component = () => {
  return (
    <ResultPage
      tone="warning"
      eyebrow="Payment cancelled"
      title="No charge was made."
      description="Your payment was cancelled. You can return to your profile whenever you're ready to try again."
      actions={
        <>
          <A href="/profile">
            <Button variant="primary" class="btn-block">Return to profile</Button>
          </A>
          <A href="/">
            <Button variant="secondary" class="btn-block">Back to home</Button>
          </A>
        </>
      }
    />
  );
};

export default PaymentCancel;
