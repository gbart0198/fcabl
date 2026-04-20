import type { JSX } from 'solid-js';

interface ToastProps {
    message: string | JSX.Element;
    onDismiss: () => void;
}

export default function Toast(props: ToastProps) {
    return (
        <div
            style="position: fixed; bottom: 1.5rem; left: 50%; transform: translateX(-50%); z-index: 9999; width: calc(100vw - 2rem); max-width: 26rem; background: rgba(20, 30, 50, 0.97); border: 1px solid rgba(212,185,63,0.35); border-radius: 10px; padding: 0.75rem 1rem; display: flex; align-items: flex-start; gap: 0.65rem; box-shadow: 0 4px 24px rgba(0,0,0,0.45);"
            role="status"
            aria-live="polite"
        >
            {/* Warning icon */}
            <svg
                style="width: 1.1rem; height: 1.1rem; flex-shrink: 0; margin-top: 0.1rem; color: #d4b93f;"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                viewBox="0 0 24 24"
                aria-hidden="true"
            >
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>

            {/* Message */}
            <span style="flex: 1; font-size: 0.85rem; line-height: 1.45; color: #fde68a;">
                {props.message}
            </span>

            {/* Dismiss button */}
            <button
                onClick={props.onDismiss}
                aria-label="Dismiss notification"
                style="flex-shrink: 0; margin-top: 0.05rem; padding: 0.1rem; background: transparent; border: none; cursor: pointer; color: rgba(253,230,138,0.5); line-height: 1; border-radius: 4px; transition: color 0.15s;"
                onMouseEnter={(e) => (e.currentTarget.style.color = '#fde68a')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(253,230,138,0.5)')}
            >
                <svg
                    style="width: 1rem; height: 1rem; display: block;"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.5"
                    stroke-linecap="round"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
            </button>
        </div>
    );
}
