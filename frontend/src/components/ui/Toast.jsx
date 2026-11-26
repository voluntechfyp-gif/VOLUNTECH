import { useEffect } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

const VARIANT_STYLES = {
  error: {
    container: 'bg-red-950/95 border-red-500/50 text-white shadow-red-950/40',
    iconBg: 'bg-red-500/20 text-red-300',
    Icon: AlertCircle,
    role: 'alert',
    ariaLive: 'assertive',
  },
  warning: {
    container: 'bg-amber-950/95 border-amber-500/50 text-amber-50 shadow-amber-950/40',
    iconBg: 'bg-amber-500/20 text-amber-300',
    Icon: AlertTriangle,
    role: 'status',
    ariaLive: 'polite',
  },
  success: {
    container: 'bg-emerald-950/95 border-emerald-500/50 text-white shadow-emerald-950/40',
    iconBg: 'bg-emerald-500/20 text-emerald-300',
    Icon: CheckCircle2,
    role: 'status',
    ariaLive: 'polite',
  },
  info: {
    container: 'bg-surface-900/95 border-brand-500/40 text-white shadow-surface-950/40',
    iconBg: 'bg-brand-500/20 text-brand-300',
    Icon: Info,
    role: 'status',
    ariaLive: 'polite',
  },
};

/**
 * Reusable Floating Toast Notification Component (VT-FE-15)
 */
export default function Toast({
  toast,
  onClose,
  autoHideMs = 0,
  className = '',
}) {
  useEffect(() => {
    if (!toast || !autoHideMs || autoHideMs <= 0 || !onClose) {
      return undefined;
    }

    const timer = setTimeout(() => {
      onClose();
    }, autoHideMs);

    return () => clearTimeout(timer);
  }, [toast, autoHideMs, onClose]);

  if (!toast) return null;

  const variant = VARIANT_STYLES[toast.type] || VARIANT_STYLES.info;
  const Icon = variant.Icon;

  return (
    <div
      role={variant.role}
      aria-live={variant.ariaLive}
      className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-2xl backdrop-blur-md animate-scale-pop ${variant.container} ${className}`}
    >
      <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${variant.iconBg}`}>
        <Icon className="h-4.5 w-4.5" />
      </div>

      <div className="min-w-0 flex-1">
        {toast.title && <p className="text-sm font-bold leading-snug">{toast.title}</p>}
        {toast.message && (
          <p className="mt-0.5 text-xs leading-relaxed opacity-90">{toast.message}</p>
        )}
      </div>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="ml-1 shrink-0 rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
