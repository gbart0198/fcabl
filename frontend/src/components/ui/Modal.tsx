import { Show, type JSX } from 'solid-js';
import { Portal } from 'solid-js/web';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: JSX.Element;
}

export default function Modal(props: ModalProps) {
  const handleBackdropClick = (e: MouseEvent) => {
    if (e.target === e.currentTarget) {
      props.onClose();
    }
  };

  return (
    <Show when={props.isOpen}>
      <Portal>
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          onClick={handleBackdropClick}
        >
          <div class="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
            <Show when={props.title}>
              <h2 class="text-2xl font-bold text-primary mb-4">{props.title}</h2>
            </Show>
            {props.children}
          </div>
        </div>
      </Portal>
    </Show>
  );
}
