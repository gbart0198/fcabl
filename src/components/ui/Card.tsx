import type { JSX } from 'solid-js';

interface CardProps {
  class?: string;
  children: JSX.Element;
}

export default function Card(props: CardProps) {
  return (
    <div
      style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); border-radius: 12px; backdrop-filter: blur(8px); box-shadow: 0 8px 24px rgba(0,0,0,0.2);"
      class={`p-6 ${props.class ?? ''}`}
    >
      {props.children}
    </div>
  );
}
