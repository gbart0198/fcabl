import { Show, createSignal } from 'solid-js';
import { useAuth } from '@/store/auth';
import AuthModal from '../ui/AuthModal';

export default function RegisterCTA() {
    const [isAuthOpen, setIsAuthOpen] = createSignal(false);
    const auth = useAuth();

    return (
        <Show when={!auth.isAuthLoading() && !auth.isAuthenticated()}>
            <section class="register-section">
                <div class="app-container">
                    <div class="register-card">
                        <div>
                            <div class="eyebrow">Registration</div>
                            <h2 class="display-lg" style="margin: 8px 0 8px;">
                                Ready to play?
                            </h2>
                            <p>
                                Join the Fairfield County Adult Basketball League. Create an account to
                                register, pay league fees, and get your team assignment.
                            </p>
                        </div>
                        <div class="register-actions">
                            <button type="button" class="btn btn-accent btn-lg" onClick={() => setIsAuthOpen(true)}>
                                Create an account
                            </button>
                            <button type="button" class="btn btn-ghost btn-lg register-signin" onClick={() => setIsAuthOpen(true)}>
                                I already have one
                            </button>
                        </div>
                    </div>
                </div>

                <style>{`
                    .register-section {
                        padding: 8px 0 40px;
                    }

                    @media (min-width: 768px) {
                        .register-section { padding-bottom: 64px; }
                    }

                    .register-card {
                        display: flex;
                        flex-direction: column;
                        gap: 24px;
                        padding: 28px 24px;
                        border-radius: var(--radius-xl);
                        background: var(--surface);
                        border: 1px solid var(--line);
                        box-shadow: var(--shadow-sm);
                    }

                    @media (min-width: 768px) {
                        .register-card {
                            flex-direction: row;
                            align-items: center;
                            justify-content: space-between;
                            gap: 48px;
                            padding: 40px;
                        }
                    }

                    .register-card p {
                        margin: 0;
                        max-width: 520px;
                        color: var(--ink-2);
                        font-size: 14.5px;
                        line-height: 1.65;
                    }

                    .register-actions {
                        display: flex;
                        flex-direction: column;
                        gap: 8px;
                        flex-shrink: 0;
                    }

                    .register-signin {
                        color: var(--ink-3);
                    }
                `}</style>
            </section>
        </Show>
    );
}
