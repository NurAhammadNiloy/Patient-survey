import { jsx as _jsx } from "react/jsx-runtime";
import { useState } from 'react';
import { cn } from '../../lib/utils';
export function Tabs({ tabs, onChange, value }) {
    const [internal, setInternal] = useState(tabs[0]?.id);
    const active = value ?? internal;
    return (_jsx("div", { className: "flex flex-wrap items-center gap-2 rounded-2xl bg-slate-100 p-1", children: tabs.map((tab) => {
            const isActive = tab.id === active;
            return (_jsx("button", { onClick: () => {
                    setInternal(tab.id);
                    onChange?.(tab.id);
                }, className: cn('rounded-xl px-4 py-2 text-sm font-semibold transition', isActive ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-600 hover:bg-white'), children: tab.label }, tab.id));
        }) }));
}
