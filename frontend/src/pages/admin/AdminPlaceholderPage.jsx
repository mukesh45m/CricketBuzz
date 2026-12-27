import { useLocation } from 'react-router-dom';
import { Construction } from 'lucide-react';
import { Card, Badge } from '../../components/ui';
export function AdminPlaceholderPage({ title }) {
  const location = useLocation();
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#00E676]">
          Administration
        </p>
        <h1 className="mt-2 text-2xl font-black text-white">{title}</h1>
        <p className="mt-2 text-sm text-slate-400">
          Manage and monitor this section of CricketBuzz.
        </p>
      </div>
      <Card className="border border-[#1E2B23] bg-[#0E1511] p-8 text-center">
        <Construction className="mx-auto h-10 w-10 text-[#00E676]" />
        <h2 className="mt-4 text-lg font-bold text-white">
          Section under development
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
          This section is connected to the Admin Panel navigation.
          Its functionality and backend integration will be added next.
        </p>
        <div className="mt-4">
          <Badge tone="amber">Coming soon</Badge>
        </div>
        <p className="mt-4 text-xs text-slate-600">
          Route: {location.pathname}
        </p>
      </Card>
    </div>
  );
}
