import React from 'react';
import { X } from 'lucide-react';
import { useSonara } from '../store/useSonaraStore';

export const ToastHost: React.FC = () => {
  const { toasts, dismissToast } = useSonara();
  if (toasts.length === 0) return null;

  return (
    <div className="toast-host" aria-live="polite" aria-atomic="true">
      {toasts.map((item) => (
        <div key={item.id} className={`toast-item ${item.tone}`} role="status">
          <span style={{ flex: 1 }}>{item.message}</span>
          {item.actionLabel && item.onAction && (
            <button
              className="toast-action"
              onClick={() => {
                item.onAction?.();
                dismissToast(item.id);
              }}
            >
              {item.actionLabel}
            </button>
          )}
          <button
            className="icon-btn"
            style={{ width: 26, height: 26 }}
            onClick={() => dismissToast(item.id)}
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
};
