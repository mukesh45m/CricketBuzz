
const COLORS = {
  green: 'bg-accent-500',
  red: 'bg-live',
  amber: 'bg-warn',
  slate: 'bg-slate-400',
};

export function StatusDot({
  color = 'slate',
  pulse = false,
  className = '',
}) {
  const dotColor = COLORS[color] || COLORS.slate;

  return (
    <span
      className={`relative inline-flex h-2 w-2 shrink-0 ${className}`}
      aria-hidden="true"
    >
      {pulse && (
        <span
          className={`absolute inset-0 animate-live-dot rounded-full opacity-75 ${dotColor}`}
        />
      )}

      <span
        className={`relative inline-flex h-2 w-2 rounded-full ${dotColor}`}
      />
    </span>
  );
}
