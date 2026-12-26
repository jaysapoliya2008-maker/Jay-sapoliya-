import { useEffect } from 'react';
import { Undo2, X } from 'lucide-react';
import { ToastMessage } from '../hooks/useSpendWise';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(onDismiss, toast.onUndo ? 6000 : 3500);
    return () => window.clearTimeout(timeout);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return (
    <div
      className="fixed bottom-[70px] sm:bottom-[90px] left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md animate-fade-in"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-700 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 px-4 py-3 text-sm text-white shadow-lg">
        <span className="truncate">{toast.message}</span>
        <div className="flex items-center gap-2 shrink-0">
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                onDismiss();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 px-2.5 py-1 text-xs font-medium text-white transition-colors whitespace-nowrap"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Undo
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
