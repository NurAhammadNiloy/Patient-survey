import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Stethoscope, Wand2 } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '../ui/button';
export function Topbar() {
    const location = useLocation();
    const isDashboard = location.pathname === '/';
    return (_jsx("header", { className: "sticky top-0 z-30 bg-white/80 backdrop-blur print:hidden", children: _jsxs("div", { className: "mx-auto flex max-w-6xl items-center justify-between px-4 py-4", children: [_jsxs(Link, { to: "/", className: "flex items-center gap-2 text-xl font-semibold text-slate-900", children: [_jsx("span", { className: "inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-700 shadow-inner", children: _jsx(Stethoscope, { className: "h-5 w-5" }) }), "Patient Survey"] }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx(Button, { asChild: true, variant: "ghost", size: "sm", className: "hidden sm:inline-flex", children: _jsx(Link, { to: "/cases/new", children: "New case" }) }), !isDashboard && (_jsx(Button, { asChild: true, variant: "outline", size: "sm", children: _jsx(Link, { to: "/", children: "Back to dashboard" }) })), _jsxs("a", { className: "inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-700", href: "https://openai.com", target: "_blank", rel: "noreferrer", children: [_jsx(Wand2, { className: "h-4 w-4" }), "AI powered"] })] })] }) }));
}
