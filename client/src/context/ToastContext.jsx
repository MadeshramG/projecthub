import { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', durationMs = 4000) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      if (durationMs > 0) {
        setTimeout(() => dismiss(id), durationMs);
      }
    },
    [dismiss]
  );

  const toast = {
    success: (msg) => showToast(msg, 'success'),
    error: (msg) => showToast(msg, 'error', 5500),
    info: (msg) => showToast(msg, 'info'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex max-w-sm flex-col gap-2.5">
        {toasts.map((t) => {
          const styles =
            t.type === 'success'
              ? 'border-emerald-500 bg-zinc-950 text-emerald-300'
              : t.type === 'error'
                ? 'border-rose-500 bg-zinc-950 text-rose-300'
                : 'border-blue-500 bg-zinc-950 text-blue-300';

          const badge =
            t.type === 'success' ? 'SUCCESS' : t.type === 'error' ? 'ERROR' : 'INFO';

          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-none border px-4 py-3 shadow-2xl transition-all ${styles}`}
            >
              <span className="mt-0.5 border border-current px-1.5 py-0.5 text-[10px] font-bold tracking-wider">
                {badge}
              </span>
              <p className="flex-1 text-sm font-medium leading-snug text-zinc-100">{t.message}</p>
              <button
                onClick={() => dismiss(t.id)}
                className="px-1.5 py-0.5 text-xs font-bold opacity-80 hover:opacity-100"
                aria-label="Close notification"
              >
                Close
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};
