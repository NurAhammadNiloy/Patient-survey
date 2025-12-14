import { useMemo, useState } from 'react';
import { Inbox, Plus, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardHeader } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Tabs } from '../components/ui/tabs';
import { Skeleton } from '../components/ui/skeleton';
import { useCases, useScenarios } from '../hooks/useApi';
import { CaseStatus } from '../types/api';

const tabs = [
  { id: 'draft', label: 'Drafts' },
  { id: 'submitted', label: 'Submitted' }
];

export function Dashboard() {
  const [active, setActive] = useState<CaseStatus>('draft');
  const [search, setSearch] = useState('');

  const {
    data: cases = [],
    isLoading: loadingCases,
    isError: errorCases,
    error: casesError
  } = useCases(active);
  const {
    data: scenarios = [],
    isLoading: loadingScenarios,
    isError: errorScenarios
  } = useScenarios();

  const filtered = useMemo(() => {
    const list = cases ?? [];
    if (!search) return list;
    return list.filter((c) => c.title.toLowerCase().includes(search.toLowerCase()));
  }, [cases, search]);

  if (errorCases) toast.error(casesError instanceof Error ? casesError.message : 'Failed to load cases');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Case dashboard</h1>
          <p className="text-slate-500">Track drafts and submitted assessments.</p>
        </div>
        <Button asChild>
          <Link to="/cases/new">
            <Plus className="h-4 w-4" /> New case
          </Link>
        </Button>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs tabs={tabs} value={active} onChange={(id) => setActive(id as CaseStatus)} />
          <div className="relative w-64 max-w-full">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input placeholder="Search cases" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {loadingCases &&
            Array.from({ length: 4 }).map((_, idx) => (
              <Card key={`case-skel-${idx}`} className="h-full">
                <div className="space-y-3 p-4">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </Card>
            ))}
          {errorCases && <p className="text-sm text-red-500">Failed to load cases.</p>}
          {!loadingCases && !errorCases && filtered.length === 0 && (
            <div className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-soft">
                <Inbox className="h-5 w-5 text-slate-500" />
              </div>
              <p className="font-semibold text-slate-800">No cases yet</p>
              <p className="text-sm text-slate-500">Create a case to start a survey workflow.</p>
              <div className="mt-3 flex justify-center">
                <Button asChild>
                  <Link to="/cases/new">
                    <Plus className="h-4 w-4" /> New case
                  </Link>
                </Button>
              </div>
            </div>
          )}
          {filtered.map((c) => (
            <Link key={c.id} to={`/cases/${c.id}`} className="block transition hover:-translate-y-0.5 hover:shadow-lg">
              <Card className="h-full">
                <CardHeader title={c.title} subtitle={new Date(c.updatedAt).toLocaleString()} />
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <Badge variant={c.status === 'submitted' ? 'success' : 'brand'}>{c.status}</Badge>
                  <span>Updated {new Date(c.updatedAt).toLocaleDateString()}</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader title="Scenario library" subtitle="Pre-built patient profiles to practice" />
        <div className="grid gap-3 sm:grid-cols-2">
          {loadingScenarios &&
            Array.from({ length: 4 }).map((_, idx) => (
              <div key={`scen-skel-${idx}`} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-soft">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="mt-2 h-3 w-3/4" />
                <Skeleton className="mt-2 h-3 w-1/2" />
              </div>
            ))}
          {errorScenarios && <p className="text-sm text-red-500">Failed to load scenarios.</p>}
          {scenarios.map((s) => (
            <div key={s.id} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-soft">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-900">{s.title}</h3>
                <Badge variant="brand">Profile</Badge>
              </div>
              <p className="mt-1 text-sm text-slate-600">{s.summary}</p>
              <p className="mt-2 text-xs text-slate-500">Personality: {s.personality}</p>
            </div>
          ))}
          {!loadingScenarios && !errorScenarios && scenarios.length === 0 && <p className="text-sm text-slate-500">No scenarios yet.</p>}
        </div>
      </Card>
    </div>
  );
}
