import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react';

const STYLES = {
  error: {
    container: 'border-live/30 bg-live/10 text-red-200',
    icon: AlertCircle,
    iconColor: 'text-red-400',
  },
  success: {
    container: 'border-accent-500/30 bg-accent-500/10 text-emerald-100',
    icon: CheckCircle2,
    iconColor: 'text-accent-500',
  },
  warning: {
    container: 'border-warn/30 bg-warn/10 text-amber-100',
    icon: TriangleAlert,
    iconColor: 'text-amber-400',
  },
  info: {
    container: 'border-info/30 bg-info/10 text-sky-100',
    icon: Info,
    iconColor: 'text-sky-400',
  },
};

export function Alert({ tone = 'info', title, children, className = '' }) {
  const style = STYLES[tone] || STYLES.info;
  const Icon = style.icon;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${style.container} ${className}`}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconColor}`} />
      <div className="min-w-0 flex-1 space-y-0.5">
        {title && <p className="font-semibold text-white">{title}</p>}
        <div className="text-xs leading-relaxed opacity-95">{children}</div>
      </div>
    </div>
  );
}
