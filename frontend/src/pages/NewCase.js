import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Card, CardHeader } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Select } from '../components/ui/select';
import { createCase } from '../lib/api';
import { useScenarios } from '../hooks/useApi';
export function NewCase() {
    const nav = useNavigate();
    const [title, setTitle] = useState('');
    const [scenarioId, setScenarioId] = useState('');
    const { data: scenarios = [], isLoading, isError } = useScenarios();
    const mutation = useMutation({
        mutationFn: () => createCase({ title, scenarioId: scenarioId || undefined }),
        onSuccess: (data) => {
            toast.success('Case created');
            nav(`/cases/${data.id}`);
        },
        onError: () => toast.error('Failed to create case')
    });
    return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold", children: "New case" }), _jsx("p", { className: "text-slate-500", children: "Create a draft case and optionally start from a scenario profile." })] }), _jsxs(Card, { className: "max-w-2xl", children: [_jsx(CardHeader, { title: "Case details" }), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { children: [_jsx("label", { className: "text-sm font-semibold text-slate-700", children: "Title" }), _jsx(Input, { value: title, onChange: (e) => setTitle(e.target.value), placeholder: "e.g., Pre-op for laparoscopic cholecystectomy" })] }), _jsxs("div", { children: [_jsx("label", { className: "text-sm font-semibold text-slate-700", children: "Scenario (optional)" }), _jsx(Select, { value: scenarioId, onChange: (e) => setScenarioId(e.target.value), options: [{ label: 'None', value: '' }, ...scenarios.map((s) => ({ label: s.title, value: s.id }))] }), _jsx("p", { className: "mt-1 text-xs text-slate-500", children: "You can apply a scenario later inside the workspace." }), isLoading && _jsx("p", { className: "text-xs text-slate-500", children: "Loading scenarios\u2026" }), isError && _jsx("p", { className: "text-xs text-red-500", children: "Failed to load scenarios." })] }), _jsx(Button, { disabled: !title || mutation.isPending, onClick: () => mutation.mutate(), children: mutation.isPending ? 'Creating…' : 'Create case' })] })] })] }));
}
