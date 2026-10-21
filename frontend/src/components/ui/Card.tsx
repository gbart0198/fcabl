import type { JSX } from 'solid-js';

interface CardProps {
  class?: string;
  children: JSX.Element;
}

export default function Card(props: CardProps) {
  return (
    <div class={`card card-pad ${props.class ?? ''}`}>
      {props.children}
    </div>
  );
}
