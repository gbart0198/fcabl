import { SignUpButton } from 'clerk-solidjs';
import Button from '../ui/Button';

export default function RegisterCTA() {
  return (
    <section class="py-20 px-4 bg-primary text-white">
      <div class="max-w-3xl mx-auto text-center">
        <h2 class="text-3xl font-bold mb-4">Ready to Play?</h2>
        <p class="text-gray-200 text-lg mb-8">
          Join the Fairfield County Adult Basketball League for the 2026 season!
        </p>
        <SignUpButton>
          <Button variant="secondary">
            Register Now for 2026!
          </Button>
        </SignUpButton>
      </div>
    </section>
  );
}
