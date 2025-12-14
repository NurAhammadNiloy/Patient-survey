import { useState } from 'react';

import { cn } from '../../lib/utils';

export function Tabs({ tabs, onChange, value }: { tabs: { id: string; label: string }[]; value?: string; onChange?: (id: string) => void }) {
  const [internal, setInternal] = useState(tabs[0]?.id);
  const active = value ?? internal;

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-slate-100 p-1">
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            onClick={() => {
              setInternal(tab.id);
              onChange?.(tab.id);
            }}
            className={cn(
              'rounded-xl px-4 py-2 text-sm font-semibold transition',
              isActive ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-600 hover:bg-white'
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
