import { Show, type JSX } from 'solid-js';
import { IconAlertTriangle, IconCheck, IconInfoCircle } from '@/icons';

type Tone = 'success' | 'error' | 'warning' | 'info';

interface ResultPageProps {
  tone: Tone;
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: JSX.Element;
  children?: JSX.Element;
}

const TONE_STYLES: Record<Tone, { bg: string; color: string; border: string }> = {
  success: { bg: 'var(--success-soft)', color: 'var(--success)', border: '#abefc6' },
  error: { bg: 'var(--danger-soft)', color: 'var(--danger)', border: '#fecdca' },
  warning: { bg: 'var(--accent-soft)', color: '#8a4b0f', border: '#fedf89' },
  info: { bg: 'var(--brand-soft)', color: 'var(--brand)', border: '#c7d7fe' },
};

export default function ResultPage(props: ResultPageProps) {
  const tone = () => TONE_STYLES[props.tone];

  return (
    <div class="page">
      <div class="app-container">
        <div
          class="card"
          style={`max-width: 540px; margin: 0 auto; padding: 32px 24px; text-align: center; border-top: 3px solid ${tone().color};`}
        >
          <div
            style={`width: 52px; height: 52px; margin: 0 auto 18px; display: flex; align-items: center; justify-content: center; border-radius: 14px; background: ${tone().bg}; color: ${tone().color}; border: 1px solid ${tone().border};`}
            aria-hidden="true"
          >
            <Show when={props.tone === 'success'} fallback={
              <Show when={props.tone === 'error' || props.tone === 'warning'} fallback={<IconInfoCircle />}>
                <IconAlertTriangle />
              </Show>
            }>
              <IconCheck />
            </Show>
          </div>

          {props.eyebrow && <div class="eyebrow" style="justify-content: center;">{props.eyebrow}</div>}
          <h1 class="display-md" style="margin: 6px 0 8px;">{props.title}</h1>
          {props.description && (
            <p class="muted" style="margin: 0 auto; max-width: 420px; font-size: 15px; line-height: 1.6;">
              {props.description}
            </p>
          )}

          <Show when={props.children}>
            <div style="margin-top: 20px; text-align: left;">{props.children}</div>
          </Show>

          {props.actions && (
            <div style="margin-top: 24px; display: flex; flex-direction: column; gap: 8px; align-items: stretch;">
              {props.actions}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
