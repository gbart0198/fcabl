import { A } from '@solidjs/router';
import type { Component } from 'solid-js';
import ResultPage from '@/components/ui/ResultPage';
import Button from '@/components/ui/Button';

const PaymentError: Component = () => {
  return (
    <ResultPage
      tone="error"
      title="Payment not completed"
      description="Return to your profile to try again, or contact support if it keeps failing."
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
