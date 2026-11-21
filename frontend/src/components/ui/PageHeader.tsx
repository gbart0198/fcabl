import type { JSX } from 'solid-js';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: JSX.Element;
}

export default function PageHeader(props: PageHeaderProps) {
  return (
    <header class="page-header">
      <div style="min-width: 0;">
        <h1 class="display-lg">{props.title}</h1>
        {props.description && (
          <p class="muted" style="margin-top: 8px; max-width: 560px; font-size: 15px; line-height: 1.6;">
            {props.description}
          </p>
        )}
      </div>
      {props.actions && <div class="page-header-actions">{props.actions}</div>}
    </header>
  );
}
