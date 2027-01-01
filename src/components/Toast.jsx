import React from 'react';
import { CheckCircle2, Info, Sparkles, X } from 'lucide-react';

export function ToastStack({ toasts, onDismiss }) {
  if (!toasts.length) return null;
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map(t => {
        const Icon = t.kind === 'ai' ? Sparkles : t.kind === 'info' ? Info : CheckCircle2;
        return (
          <div key={t.id} className={'toast-item ' + (t.kind || 'ok')}>
            <Icon size={16}/>
            <span>{t.text}</span>
            <button type="button" onClick={() => onDismiss(t.id)} aria-label="Dismiss notification">
              <X size={13}/>
            </button>
          </div>
        );
      })}
    </div>
  );
}
