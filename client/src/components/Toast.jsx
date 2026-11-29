import React from 'react';

/**
 * Toast notifications container with accessible aria-live region.
 * Calm, professional styling.
 *
 * @param {{ toasts: Array<{ id: number, message: string, type: 'success'|'error'|'info' }>, removeToast: (id: number) => void }} props
 */
export function Toast({ toasts = [], removeToast = () => {} }) {
  if (!toasts || toasts.length === 0) return null;

  const getTypeStyles = (type) => {
    switch (type) {
      case 'success':
        return 'bg-slate-900 text-white border-slate-950';
      case 'error':
        return 'bg-red-900 text-white border-red-950';
      case 'info':
      default:
        return 'bg-slate-800 text-white border-slate-900';
    }
  };

  return (
    <aside
      aria-label="Notifications"
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`pointer-events-auto flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md shadow-md border text-xs font-medium ${getTypeStyles(
            toast.type
          )}`}
        >
          <p className="truncate break-words">{toast.message}</p>
          <button
            type="button"
            onClick={() => removeToast(toast.id)}
            aria-label="Dismiss notification"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-300 hover:text-white rounded focus:outline-none focus-visible:ring-1 focus-visible:ring-white"
          >
            <span aria-hidden="true" className="text-base leading-none">×</span>
          </button>
        </div>
      ))}
    </aside>
  );
}

export default Toast;
