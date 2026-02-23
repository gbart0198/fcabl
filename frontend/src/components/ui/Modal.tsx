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
          style="position: fixed; inset: 0; z-index: 50; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.75); backdrop-filter: blur(4px);"
          onClick={handleBackdropClick}
        >
          <div style="background: #0d1b2e; border: 1px solid rgba(255,255,255,0.10); border-radius: 16px; box-shadow: 0 24px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(212,185,63,0.06); max-width: 28rem; width: calc(100% - 2rem); padding: 1.75rem; animation: modalIn 0.25s cubic-bezier(0.16,1,0.3,1) both;">
            <Show when={props.title}>
              <h2 style="font-family: 'Barlow Condensed', sans-serif; font-size: 1.5rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #ffffff; margin-bottom: 1.25rem;">
                {props.title}
              </h2>
            </Show>
            {props.children}
          </div>
        </div>
        <style>{`
          @keyframes modalIn {
            from { opacity: 0; transform: translateY(16px) scale(0.97); }
            to   { opacity: 1; transform: translateY(0) scale(1); }
          }
        `}</style>
      </Portal>
    </Show>
  );
}
