import { Stethoscope, Wand2 } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

import { Button } from '../ui/button';

export function Topbar() {
  const location = useLocation();
  const isDashboard = location.pathname === '/';

  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link to="/" className="flex items-center gap-2 text-xl font-semibold text-slate-900">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-700 shadow-inner">
            <Stethoscope className="h-5 w-5" />
          </span>
          Patient Survey
        </Link>
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link to="/cases/new">New case</Link>
          </Button>
          {!isDashboard && (
            <Button asChild variant="outline" size="sm">
              <Link to="/">Back to dashboard</Link>
            </Button>
          )}
          <a
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-700"
            href="https://openai.com"
            target="_blank"
            rel="noreferrer"
          >
            <Wand2 className="h-4 w-4" />
            AI powered
          </a>
        </div>
      </div>
    </header>
  );
}
