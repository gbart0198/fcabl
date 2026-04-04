import type { JSX } from "solid-js";

interface ChevronProps {
  class?: string;
  style?: JSX.CSSProperties;
}

interface ChevronDownProps extends ChevronProps {
  expanded?: boolean;
}

export const ChevronDown = (props: ChevronDownProps): JSX.Element => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    class={props.class ?? "w-4 h-4"}
    style={{
      transition: "transform 0.2s ease",
      transform: props.expanded ? "rotate(180deg)" : "rotate(0deg)",
      ...props.style,
    }}
  >
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

export const ChevronUp = (props: ChevronProps): JSX.Element => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    class={props.class ?? "w-4 h-4"}
    style={props.style}
  >
    <polyline points="18 15 12 9 6 15" />
  </svg>
);

export const ChevronLeft = (props: ChevronProps): JSX.Element => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    class={props.class ?? "w-4 h-4"}
    style={props.style}
  >
    <polyline points="15 18 9 12 15 6" />
  </svg>
);

export const ChevronRight = (props: ChevronProps): JSX.Element => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    class={props.class ?? "w-4 h-4"}
    style={props.style}
  >
    <polyline points="9 18 15 12 9 6" />
  </svg>
);
