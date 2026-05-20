import { createContext, useContext, useMemo, useState } from "react";

type ToastVariant = "success" | "error" | "info" | "warning";
type ToastItem = { id: string; variant: ToastVariant; title: string; message?: string };

type ToastContextType = {
  push: (t: Omit<ToastItem, "id">) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
};

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const remove = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  const push = (t: Omit<ToastItem, "id">) => {
    const id = `${Date.now()}_${Math.random().toString(16).slice(2)}`;
    const toast: ToastItem = { id, ...t };
    setToasts((prev) => [toast, ...prev].slice(0, 4));
    window.setTimeout(() => remove(id), 3600);
  };

  const api = useMemo<ToastContextType>(
    () => ({
      push,
      success: (title, message) => push({ variant: "success", title, message }),
      error: (title, message) => push({ variant: "error", title, message }),
      info: (title, message) => push({ variant: "info", title, message }),
      warning: (title, message) => push({ variant: "warning", title, message })
    }),
    []
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-relevant="additions removals">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.variant}`}>
            <span>
              <strong>{t.title}</strong>
              {t.message ? ` — ${t.message}` : ""}
            </span>
            <button className="toast-x" onClick={() => remove(t.id)} aria-label="Dismiss">
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
};

