import type { JSX } from 'solid-js';

export type ButtonVariant = 'primary' | 'secondary' | 'outline';

interface ButtonProps {
  variant?: ButtonVariant;
  onClick?: () => void;
  type?: 'button' | 'submit';
  class?: string;
  disabled?: boolean;
  children: JSX.Element;
}

export default function Button(props: ButtonProps) {
  const variant = () => props.variant ?? 'primary';

  const baseClasses =
    'px-6 py-3 font-semibold rounded-lg transition-colors duration-200 cursor-pointer';

  const variantClasses = () => {
    switch (variant()) {
      case 'primary':
        return 'bg-primary text-white hover:bg-primary-light';
      case 'secondary':
        return 'bg-secondary text-primary hover:bg-secondary-light';
      case 'outline':
        return 'border-2 border-primary text-primary hover:bg-primary hover:text-white';
      default:
        return '';
    }
  };

  return (
    <button
      type={props.type ?? 'button'}
      class={`${baseClasses} ${variantClasses()} ${props.class ?? ''} ${props.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      onClick={props.onClick}
      disabled={props.disabled}
    >
      {props.children}
    </button>
  );
}
