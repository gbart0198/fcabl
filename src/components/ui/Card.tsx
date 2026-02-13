import type { JSX } from 'solid-js';

interface CardProps {
  class?: string;
  children: JSX.Element;
}

export default function Card(props: CardProps) {
  return (
    <div class={`bg-white rounded-lg shadow-md p-6 ${props.class ?? ''}`}>
      {props.children}
    </div>
  );
}
