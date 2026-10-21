import { A } from '@solidjs/router';
import type { Component } from 'solid-js';
import ResultPage from '@/components/ui/ResultPage';
import Button from '@/components/ui/Button';

const PaymentError: Component = () => {
  return (
    <ResultPage
      tone="error"
      eyebrow="Payment not completed"
      title="Something went wrong."
      description="Your transaction was not completed. Return to your profile to try again, or contact support if the issue continues."
      actions={
        <>
          <A href="/profile">
            <Button variant="primary" class="btn-block">Return to profile</Button>
          </A>
          <A href="/support">
            <Button variant="secondary" class="btn-block">Contact support</Button>
          </A>
        </>
      }
    />
  );
};

export default PaymentError;
