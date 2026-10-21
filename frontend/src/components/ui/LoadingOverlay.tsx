export default function LoadingOverlay() {
  return (
    <div
      style="position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; background: rgba(246, 247, 249, 0.72); backdrop-filter: blur(3px);"
      role="status"
      aria-label="Loading"
    >
      <style>{`
        .fcabl-overlay-spinner {
          width: 32px; height: 32px; border-radius: 50%;
          border: 2.5px solid var(--line); border-top-color: var(--brand);
          animation: fcablOverlaySpin 0.75s linear infinite;
        }
        @keyframes fcablOverlaySpin { to { transform: rotate(360deg); } }
      `}</style>
      <div class="fcabl-overlay-spinner" />
    </div>
  );
}
