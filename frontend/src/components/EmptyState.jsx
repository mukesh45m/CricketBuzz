import { Card } from './ui';

export function EmptyState({ icon: Icon, title, description, action = null }) {
  return (
    <Card className="flex flex-col items-center justify-center border-dashed border-navy-600 px-6 py-12 text-center">
      {Icon && (
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-navy-600 bg-navy-700/70 text-slate-400">
          <Icon className="h-5 w-5" />
        </span>
      )}
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      {description && <p className="mt-1 max-w-md text-xs text-slate-400">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}
