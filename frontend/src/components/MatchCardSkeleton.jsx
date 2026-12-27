import { Card } from './ui';

export function MatchCardSkeleton({ count = 3 }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <Card key={idx} className="animate-pulse p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-navy-700 pb-2.5">
            <div className="h-5 w-20 rounded-full bg-navy-700" />
            <div className="h-4 w-24 rounded bg-navy-700" />
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-lg bg-navy-700" />
                <div className="h-4 w-28 rounded bg-navy-700" />
              </div>
              <div className="h-5 w-14 rounded bg-navy-700" />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-lg bg-navy-700" />
                <div className="h-4 w-24 rounded bg-navy-700" />
              </div>
              <div className="h-5 w-14 rounded bg-navy-700" />
            </div>
          </div>
          <div className="space-y-2 border-t border-navy-700 pt-3">
            <div className="h-3.5 w-40 rounded bg-navy-700" />
            <div className="h-8 w-full rounded-lg bg-navy-700" />
          </div>
        </Card>
      ))}
    </div>
  );
}
