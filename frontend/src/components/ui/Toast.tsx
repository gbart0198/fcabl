import { Show, type JSX } from 'solid-js';

interface ToastProps {
    message: string | JSX.Element;
    onDismiss: () => void;
    variant?: 'error' | 'success' | 'info';
    /** When true, the toast plays its fade-out animation before removal. */
    exiting?: boolean;
    /** Vertical drift (px) applied while fading out. Negative = upwards. */
    driftPx?: number;
}

const ICONS = {
    error: (
        <path d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
    ),
    success: <path d="m5 13 4 4L19 7" />,
    info: <path d="M12 8h.01M11 12h1v4h1M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z" />,
};

const TONES = {
    error: { className: 'alert-error', color: '#b42318' },
    success: { className: 'alert-success', color: '#067647' },
    info: { className: 'alert-info', color: '#1657d6' },
};

export default function Toast(props: ToastProps) {
    const variant = () => props.variant ?? 'info';
    const tone = () => TONES[variant()];
    const exitingStyle = () =>
        props.exiting
            ? `opacity: 0; transform: translateY(${props.driftPx ?? -12}px);`
            : '';

    return (
        <div
            class={`alert ${tone().className}`}
            style={`align-items: center; box-shadow: var(--shadow-md); transition: opacity 0.25s ease, transform 0.25s ease; ${exitingStyle()}`}
            role={variant() === 'error' ? 'alert' : 'status'}
            aria-live={variant() === 'error' ? 'assertive' : 'polite'}
        >
            <svg
                style={`color: ${tone().color};`}
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                viewBox="0 0 24 24"
                aria-hidden="true"
            >
                {ICONS[variant()]}
            </svg>

            <span style="flex: 1; line-height: 1.45;">{props.message}</span>

            <button
                onClick={props.onDismiss}
                aria-label="Dismiss notification"
                class="icon-btn"
                style="width: 28px; height: 28px; flex-shrink: 0;"
            >
                <Show when={true}>
                    <svg
                        style="width: 14px; height: 14px;"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                </Show>
            </button>
        </div>
    );
}
