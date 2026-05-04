import { Show, createSignal } from 'solid-js';
import { useAuth } from '@/store/auth';
import Button from '../ui/Button';
import AuthModal from '../ui/AuthModal';

export default function RegisterCTA() {
  const [isAuthOpen, setIsAuthOpen] = createSignal(false);
  const auth = useAuth();

  return (
    <Show when={!auth.isAuthLoading() && !auth.isAuthenticated()}>
      <section
        style="background: linear-gradient(160deg, #060e1a 0%, #0a1628 100%); border-top: 1px solid rgba(212,185,63,0.15);"
        class="py-20 px-4 text-white"
      >
        <div class="max-w-3xl mx-auto text-center">
          <div
            style="width: 2.5rem; height: 3px; background: linear-gradient(90deg, #d4b93f, #b4992f); margin: 0 auto 1.25rem; border-radius: 2px;"
          />
          <h2
            style="font-family: 'Barlow Condensed', sans-serif; font-size: clamp(2rem, 5vw, 2.75rem); font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; color: #ffffff;"
            class="mb-4"
          >
            Ready to Play?
          </h2>
          <p style="color: rgba(255,255,255,0.5); font-size: 1.05rem; line-height: 1.6;" class="mb-8">
            Join the Fairfield County Adult Basketball League for the 2026 season!
          </p>
          <Button variant="secondary" onClick={() => setIsAuthOpen(true)}>
            Register Now for 2026!
          </Button>
        </div>

        <AuthModal isOpen={isAuthOpen()} onClose={() => setIsAuthOpen(false)} />
      </section>
    </Show>
  );
}
