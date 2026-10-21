import type { JSX } from 'solid-js';

interface EmptyStateProps {
  icon?: JSX.Element;
  title: string;
  description?: string;
  action?: JSX.Element;
}

export default function EmptyState(props: EmptyStateProps) {
  return (
    <div class="card" style="padding: 40px 24px; text-align: center;">
      {props.icon && (
        <div
          style="width: 44px; height: 44px; margin: 0 auto 14px; display: flex; align-items: center; justify-content: center; border-radius: 12px; background: var(--surface-2); color: var(--ink-3);"
          aria-hidden="true"
        >
          {props.icon}
        </div>
      )}
      <h2 style="font-size: 18px; margin: 0 0 6px;">{props.title}</h2>
      {props.description && (
        <p class="muted" style="margin: 0 auto; max-width: 420px; font-size: 14px; line-height: 1.6;">
          {props.description}
        </p>
      )}
      {props.action && <div style="margin-top: 18px; display: flex; justify-content: center;">{props.action}</div>}
    </div>
  );
}
