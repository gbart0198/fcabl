import { A } from '@solidjs/router';
import type { Component } from 'solid-js';
import ResultPage from '@/components/ui/ResultPage';
import Button from '@/components/ui/Button';

const PaymentSuccess: Component = () => {
  return (
    <ResultPage
      tone="success"
      title="Payment complete"
      description="Your remaining league fees will update shortly."
      actions={
        <A href="/profile">
          <Button variant="primary" class="btn-block">Return to profile</Button>
        </A>
      }
    />
  );
};

export default PaymentSuccess;
