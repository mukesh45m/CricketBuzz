import { Loader2 } from 'lucide-react';

export function Spinner({ label = 'Loading...', fullScreen = false, className = '' }) {
  const content = (
    <div className={`inline-flex items-center gap-2.5 text-sm text-slate-400 ${className}`}>
      <Loader2 className="h-5 w-5 animate-spin text-accent-500" />
      <span>{label}</span>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy-900">
        {content}
      </div>
    );
  }

  return content;
}
