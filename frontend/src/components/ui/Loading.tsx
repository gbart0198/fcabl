import { Component } from "solid-js";

export const LoadingState: Component<{ message: string }> = (props) => (
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 56px 0; color: var(--ink-3);">
        <div class="fcabl-spinner" aria-hidden="true" />
        <p style="font-size: 14px; margin: 0;">{props.message}</p>
        <style>{`
            .fcabl-spinner {
                width: 28px;
                height: 28px;
                border-radius: 50%;
                border: 2.5px solid var(--line);
                border-top-color: var(--brand);
                animation: fcablSpin 0.75s linear infinite;
            }
            @keyframes fcablSpin { to { transform: rotate(360deg); } }
        `}</style>
    </div>
);
