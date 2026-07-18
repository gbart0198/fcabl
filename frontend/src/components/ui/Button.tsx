import type { JSX } from 'solid-js';

export type ButtonVariant = 'primary' | 'secondary' | 'outline';

interface ButtonProps {
  variant?: ButtonVariant;
  onClick?: () => void;
  type?: 'button' | 'submit';
  class?: string;
  disabled?: boolean;
  title?: string;
  children: JSX.Element;
}

export default function Button(props: ButtonProps) {
  const variant = () => props.variant ?? 'primary';

  const baseStyle = 'px-6 py-3 font-semibold rounded-lg transition-all duration-200 cursor-pointer';

  const variantStyle = () => {
    switch (variant()) {
      case 'primary':
        return 'bg-white/10 text-white border border-white/20 hover:bg-white/20';
      case 'secondary':
        return 'bg-secondary text-primary hover:bg-secondary-light';
      case 'outline':
        return 'border-2 border-white/30 text-white hover:bg-white/10';
      default:
        return '';
    }
  };

  return (
    <button
      type={props.type ?? 'button'}
      class={`${baseStyle} ${variantStyle()} ${props.class ?? ''} ${props.disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
      onClick={props.onClick}
      disabled={props.disabled}
      title={props.title}
    >
      {props.children}
    </button>
  );
}
