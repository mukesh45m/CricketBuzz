const VARIANTS = {
  primary:
    'bg-accent-500 text-navy-950 font-semibold hover:bg-accent-400 active:bg-accent-600 disabled:bg-accent-500/40',
  secondary:
    'bg-navy-700 text-slate-100 hover:bg-navy-600 border border-navy-600 disabled:opacity-50',
  ghost:
    'bg-transparent text-slate-300 hover:text-white hover:bg-navy-700/70 disabled:opacity-50',
  danger:
    'bg-live/15 text-red-300 border border-live/30 hover:bg-live/25 disabled:opacity-50',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2 text-sm rounded-lg gap-2',
  lg: 'px-5 py-2.5 text-sm rounded-xl gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
