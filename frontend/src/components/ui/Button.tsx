import type { JSX } from 'solid-js';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'accent' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  onClick?: () => void;
  type?: 'button' | 'submit';
  class?: string;
  disabled?: boolean;
  title?: string;
  ariaLabel?: string;
  children: JSX.Element;
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  outline: 'btn-secondary',
  ghost: 'btn-ghost',
  accent: 'btn-accent',
  danger: 'btn-danger',
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: 'btn-sm',
  md: '',
  lg: 'btn-lg',
};

export default function Button(props: ButtonProps) {
  const variant = () => props.variant ?? 'primary';

  return (
    <button
      type={props.type ?? 'button'}
      class={`btn ${VARIANT_CLASS[variant()]} ${SIZE_CLASS[props.size ?? 'md']} ${props.class ?? ''}`}
      onClick={props.onClick}
      disabled={props.disabled}
      title={props.title}
      aria-label={props.ariaLabel}
    >
      {props.children}
    </button>
  );
}
