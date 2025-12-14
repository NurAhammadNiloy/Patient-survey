import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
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
const tabs = [
    { id: 'draft', label: 'Drafts' },
    { id: 'submitted', label: 'Submitted' }
];
export function Dashboard() {
    const [active, setActive] = useState('draft');
    const [search, setSearch] = useState('');
    const { data: cases = [], isLoading: loadingCases, isError: errorCases, error: casesError } = useCases(active);
    const { data: scenarios = [], isLoading: loadingScenarios, isError: errorScenarios } = useScenarios();
    const filtered = useMemo(() => {
        const list = cases ?? [];
        if (!search)
            return list;
        return list.filter((c) => c.title.toLowerCase().includes(search.toLowerCase()));
    }, [cases, search]);
    if (errorCases)
        toast.error(casesError instanceof Error ? casesError.message : 'Failed to load cases');
    return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold", children: "Case dashboard" }), _jsx("p", { className: "text-slate-500", children: "Track drafts and submitted assessments." })] }), _jsx(Button, { asChild: true, children: _jsxs(Link, { to: "/cases/new", children: [_jsx(Plus, { className: "h-4 w-4" }), " New case"] }) })] }), _jsxs(Card, { children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [_jsx(Tabs, { tabs: tabs, value: active, onChange: (id) => setActive(id) }), _jsxs("div", { className: "relative w-64 max-w-full", children: [_jsx(Search, { className: "absolute left-3 top-2.5 h-4 w-4 text-slate-400" }), _jsx(Input, { placeholder: "Search cases", value: search, onChange: (e) => setSearch(e.target.value), className: "pl-9" })] })] }), _jsxs("div", { className: "mt-4 grid gap-3 sm:grid-cols-2", children: [loadingCases &&
                                Array.from({ length: 4 }).map((_, idx) => (_jsx(Card, { className: "h-full", children: _jsxs("div", { className: "space-y-3 p-4", children: [_jsx(Skeleton, { className: "h-4 w-1/3" }), _jsx(Skeleton, { className: "h-3 w-1/2" }), _jsx(Skeleton, { className: "h-3 w-24" })] }) }, `case-skel-${idx}`))), errorCases && _jsx("p", { className: "text-sm text-red-500", children: "Failed to load cases." }), !loadingCases && !errorCases && filtered.length === 0 && (_jsxs("div", { className: "col-span-full rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center", children: [_jsx("div", { className: "mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-soft", children: _jsx(Inbox, { className: "h-5 w-5 text-slate-500" }) }), _jsx("p", { className: "font-semibold text-slate-800", children: "No cases yet" }), _jsx("p", { className: "text-sm text-slate-500", children: "Create a case to start a survey workflow." }), _jsx("div", { className: "mt-3 flex justify-center", children: _jsx(Button, { asChild: true, children: _jsxs(Link, { to: "/cases/new", children: [_jsx(Plus, { className: "h-4 w-4" }), " New case"] }) }) })] })), filtered.map((c) => (_jsx(Link, { to: `/cases/${c.id}`, className: "block transition hover:-translate-y-0.5 hover:shadow-lg", children: _jsxs(Card, { className: "h-full", children: [_jsx(CardHeader, { title: c.title, subtitle: new Date(c.updatedAt).toLocaleString() }), _jsxs("div", { className: "flex items-center gap-2 text-sm text-slate-500", children: [_jsx(Badge, { variant: c.status === 'submitted' ? 'success' : 'brand', children: c.status }), _jsxs("span", { children: ["Updated ", new Date(c.updatedAt).toLocaleDateString()] })] })] }) }, c.id)))] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "Scenario library", subtitle: "Pre-built patient profiles to practice" }), _jsxs("div", { className: "grid gap-3 sm:grid-cols-2", children: [loadingScenarios &&
                                Array.from({ length: 4 }).map((_, idx) => (_jsxs("div", { className: "rounded-2xl border border-slate-100 bg-white p-4 shadow-soft", children: [_jsx(Skeleton, { className: "h-4 w-1/3" }), _jsx(Skeleton, { className: "mt-2 h-3 w-3/4" }), _jsx(Skeleton, { className: "mt-2 h-3 w-1/2" })] }, `scen-skel-${idx}`))), errorScenarios && _jsx("p", { className: "text-sm text-red-500", children: "Failed to load scenarios." }), scenarios.map((s) => (_jsxs("div", { className: "rounded-2xl border border-slate-100 bg-white p-4 shadow-soft", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h3", { className: "text-lg font-semibold text-slate-900", children: s.title }), _jsx(Badge, { variant: "brand", children: "Profile" })] }), _jsx("p", { className: "mt-1 text-sm text-slate-600", children: s.summary }), _jsxs("p", { className: "mt-2 text-xs text-slate-500", children: ["Personality: ", s.personality] })] }, s.id))), !loadingScenarios && !errorScenarios && scenarios.length === 0 && _jsx("p", { className: "text-sm text-slate-500", children: "No scenarios yet." })] })] })] }));
}
