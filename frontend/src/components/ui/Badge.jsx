
const TONES = {
  green: 'bg-accent-500/15 text-accent-400 border-accent-500/30',
  red: 'bg-live/15 text-red-400 border-live/30',
  amber: 'bg-warn/15 text-amber-300 border-warn/30',
  blue: 'bg-accent-500/10 text-accent-400 border-accent-500/20',
  slate: 'bg-navy-700 text-slate-300 border-navy-600',
};

export function Badge({ tone = 'slate', className = '', children }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${
        TONES[tone] || TONES.slate
      } ${className}`}
    >
      {children}
    </span>
  );
}
