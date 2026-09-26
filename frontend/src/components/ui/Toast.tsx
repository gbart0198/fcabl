import type { JSX } from 'solid-js';

interface ToastProps {
    message: string | JSX.Element;
    onDismiss: () => void;
    variant?: 'error';
    /** When true, the toast plays its fade-out animation before removal. */
    exiting?: boolean;
    /** Vertical drift (px) applied while fading out. Negative = upwards. */
    driftPx?: number;
}

const THEMES = {
    default: {
        background: 'rgba(20, 30, 50, 0.97)',
        border: 'rgba(212,185,63,0.35)',
        icon: '#d4b93f',
        text: '#fde68a',
        dismissIdle: 'rgba(253,230,138,0.5)',
        dismissHover: '#fde68a',
    },
    error: {
        background: 'rgba(54, 24, 30, 0.97)',
        border: 'rgba(239,68,68,0.4)',
        icon: '#ef4444',
        text: '#fca5a5',
        dismissIdle: 'rgba(252,165,165,0.5)',
        dismissHover: '#fca5a5',
    },
};

export default function Toast(props: ToastProps) {
    const theme = () => THEMES[props.variant === 'error' ? 'error' : 'default'];
    const exitingStyle = () =>
        props.exiting
            ? `opacity: 0; transform: translateY(${props.driftPx ?? -12}px);`
            : '';

    return (
        <div
            style={`width: 100%; background: ${theme().background}; border: 1px solid ${theme().border}; border-radius: 10px; padding: 0.75rem 1rem; display: flex; align-items: flex-start; gap: 0.65rem; box-shadow: 0 4px 24px rgba(0,0,0,0.45); transition: opacity 0.25s ease, transform 0.25s ease; ${exitingStyle()}`}
            role={props.variant === 'error' ? 'alert' : 'status'}
            aria-live={props.variant === 'error' ? 'assertive' : 'polite'}
        >
            {/* Warning icon */}
            <svg
                style={`width: 1.1rem; height: 1.1rem; flex-shrink: 0; margin-top: 0.1rem; color: ${theme().icon};`}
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
            <span style={`flex: 1; font-size: 0.85rem; line-height: 1.45; color: ${theme().text};`}>
                {props.message}
            </span>

            {/* Dismiss button */}
            <button
                onClick={props.onDismiss}
                aria-label="Dismiss notification"
                style={`flex-shrink: 0; margin-top: 0.05rem; padding: 0.1rem; background: transparent; border: none; cursor: pointer; color: ${theme().dismissIdle}; line-height: 1; border-radius: 4px; transition: color 0.15s;`}
                onMouseEnter={(e) => (e.currentTarget.style.color = theme().dismissHover)}
                onMouseLeave={(e) => (e.currentTarget.style.color = theme().dismissIdle)}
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
