import { type JSX } from "solid-js";
import { createStore } from "solid-js/store";

export interface ToastItem {
  id: number;
  key?: string;
  message: string | JSX.Element;
  variant?: "error";
  durationMs?: number;
  onDismiss?: () => void;
  /** Marks a toast that is fading out; it is removed once the fade completes. */
  exiting?: boolean;
  /** Vertical drift (px) applied while fading out. */
  driftPx?: number;
}

/** How long a toast plays its fade-out before being removed from the list. */
const FADE_MS = 500;

/** Vertical drift (px) applied while fading out. Negative = upwards. */
const FADE_DRIFT_PX = -12;

const DEFAULT_MAX_TOASTS = 2;

// A store (not a signal) so that mutating `exiting` on an item keeps the same
// item reference. Solid's <For> keys rows by reference: replacing the item
// object would recreate the DOM node and skip the CSS transition entirely.
const [toasts, setToasts] = createStore<ToastItem[]>([]);

/** Returns a reactive accessor for the toast list: `getToasts()()` is the array. */
export function getToasts() {
  return () => toasts;
}

let nextToastId = 1;
let maxToasts = DEFAULT_MAX_TOASTS;
const toastTimers = new Map<number, number>();

export function setMaxToasts(max: number) {
  maxToasts = Math.max(1, max);
}

export function enqueueToast(toast: Omit<ToastItem, "id">) {
  if (toast.key && toasts.some((t) => t.key === toast.key)) {
    return;
  }

  const id = nextToastId++;
  const item: ToastItem = { id, ...toast };
  setToasts((prev) => [...prev, item]);

  // If the new toast puts us over the limit, evict the oldest visible one.
  const visible = toasts.filter((t) => !t.exiting);
  if (visible.length > maxToasts) {
    dismissToast(visible[0].id);
  }

  if (item.durationMs != null && item.durationMs > 0) {
    const timeoutId = window.setTimeout(() => {
      dismissToast(id);
    }, item.durationMs);
    toastTimers.set(id, timeoutId);
  }
}

export function dismissToast(toastId: number) {
  const target = toasts.find((t) => t.id === toastId);
  if (!target || target.exiting) return;

  // Start the fade-out; the item stays in the list until the fade completes.
  const index = toasts.findIndex((t) => t.id === toastId);
  if (index === -1) return;
  setToasts(index, "exiting", true);
  setToasts(index, "driftPx", FADE_DRIFT_PX);

  const timerId = toastTimers.get(toastId);
  if (timerId != null) {
    window.clearTimeout(timerId);
    toastTimers.delete(toastId);
  }

  target.onDismiss?.();

  const fadeTimerId = window.setTimeout(() => {
    toastTimers.delete(toastId);
    setToasts(toasts.filter((t) => t.id !== toastId));
  }, FADE_MS);
  toastTimers.set(toastId, fadeTimerId);
}

export function dismissToastsByKey(key: string) {
  const ids = toasts
    .filter((t) => t.key === key)
    .map((t) => t.id);
  for (const id of ids) dismissToast(id);
}
