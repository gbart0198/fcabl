import { createSignal, type JSX } from "solid-js";

export interface ToastItem {
  id: number;
  key?: string;
  message: string | JSX.Element;
  durationMs?: number;
  onDismiss?: () => void;
}

const [toasts, setToasts] = createSignal<ToastItem[]>([]);
let nextToastId = 1;
const toastTimers = new Map<number, number>();

export function getToasts() {
  return toasts;
}

export function enqueueToast(toast: Omit<ToastItem, "id">) {
  if (toast.key && toasts().some((t) => t.key === toast.key)) {
    return;
  }

  const id = nextToastId++;
  const item: ToastItem = { id, ...toast };
  setToasts((prev) => [...prev, item]);

  if (item.durationMs != null && item.durationMs > 0) {
    const timeoutId = window.setTimeout(() => {
      dismissToast(id);
    }, item.durationMs);
    toastTimers.set(id, timeoutId);
  }
}

export function dismissToast(toastId: number) {
  let dismissed: ToastItem | undefined;
  setToasts((prev) => {
    const index = prev.findIndex((t) => t.id === toastId);
    if (index === -1) return prev;
    dismissed = prev[index];
    const next = [...prev];
    next.splice(index, 1);
    return next;
  });

  const timerId = toastTimers.get(toastId);
  if (timerId != null) {
    window.clearTimeout(timerId);
    toastTimers.delete(toastId);
  }

  dismissed?.onDismiss?.();
}

export function dismissToastsByKey(key: string) {
  const ids = toasts()
    .filter((t) => t.key === key)
    .map((t) => t.id);
  for (const id of ids) dismissToast(id);
}
