import { For } from 'solid-js';

export interface SegmentOption<T extends string | number> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string | number> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}

export default function SegmentedControl<T extends string | number>(props: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={props.ariaLabel}
      style="display: inline-flex; align-items: center; gap: 2px; padding: 3px; border-radius: 10px; background: var(--surface-2);"
    >
      <For each={props.options}>
        {(option) => {
          const active = () => props.value === option.value;
          return (
            <button
              type="button"
              role="tab"
              aria-selected={active()}
              onClick={() => props.onChange(option.value)}
              style={{
                border: '0',
                'border-radius': '8px',
                padding: '7px 12px',
                'min-height': '32px',
                background: active() ? 'var(--surface)' : 'transparent',
                color: active() ? 'var(--ink)' : 'var(--ink-3)',
                'box-shadow': active() ? 'var(--shadow-sm)' : 'none',
                'font-size': '13px',
                'font-weight': active() ? '600' : '500',
                transition: 'background 150ms ease, color 150ms ease',
              }}
            >
              {option.label}
            </button>
          );
        }}
      </For>
    </div>
  );
}
