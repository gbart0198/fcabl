import { type JSX } from "solid-js";
import { createStore } from "solid-js/store";

export interface ToastItem {
  id: number;
  key?: string;
  message: string | JSX.Element;
  variant?: "error";
  durationMs?: number;
  onDismiss?: () => void;
  exiting?: boolean;
  driftPx?: number;
}

const FADE_MS = 500;

const FADE_DRIFT_PX = -12;

const DEFAULT_MAX_TOASTS = 2;

const [toasts, setToasts] = createStore<ToastItem[]>([]);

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
