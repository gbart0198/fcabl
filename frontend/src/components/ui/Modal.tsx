import { Show, createEffect, onCleanup, type JSX } from 'solid-js';
import { Portal } from 'solid-js/web';
import { IconX } from '@/icons';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  size?: 'sm' | 'md' | 'lg';
  children: JSX.Element;
}

export default function Modal(props: ModalProps) {
  const handleBackdropClick = (e: MouseEvent) => {
    if (e.target === e.currentTarget) {
      props.onClose();
    }
  };

  createEffect(() => {
    if (!props.isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') props.onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    onCleanup(() => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    });
  });

  const sizeClass = () =>
    props.size === 'sm' ? 'modal-panel-sm' : props.size === 'lg' ? 'modal-panel-lg' : '';

  return (
    <Show when={props.isOpen}>
      <Portal>
        <div class="modal-backdrop" onClick={handleBackdropClick} role="presentation">
          <div
            class={`modal-panel ${sizeClass()}`}
            role="dialog"
            aria-modal="true"
            aria-label={props.title ?? 'Dialog'}
          >
            <div class="modal-handle" aria-hidden="true" />
            <div class="modal-head">
              <Show when={props.title}>
                <h2 class="modal-title">{props.title}</h2>
              </Show>
              <button type="button" class="icon-btn" onClick={props.onClose} aria-label="Close dialog">
                <IconX />
              </button>
            </div>
            {props.children}
          </div>
        </div>
      </Portal>
    </Show>
  );
}
