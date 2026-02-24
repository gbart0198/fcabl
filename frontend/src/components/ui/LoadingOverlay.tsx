export default function LoadingOverlay() {
  return (
    <div
      style="position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; background: rgba(10, 22, 40, 0.75); backdrop-filter: blur(2px);"
    >
      <style>{`@keyframes auth-spin { to { transform: rotate(360deg); } }`}</style>
      <div
        style="width: 3rem; height: 3rem; border-radius: 50%; border: 3px solid rgba(212,185,63,0.2); border-top-color: #d4b93f; animation: auth-spin 0.8s linear infinite;"
      />
    </div>
  );
}
