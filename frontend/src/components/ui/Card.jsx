export function Card({ className = '', children, ...props }) {
  return (
    <div
      className={`rounded-xl border border-navy-700 bg-navy-800 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
