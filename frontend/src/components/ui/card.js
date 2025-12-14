import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cn } from '../../lib/utils';
export function Card({ className = '', children }) {
    return _jsx("div", { className: cn('rounded-2xl border border-slate-100 bg-white p-4 shadow-soft', className), children: children });
}
export function CardHeader({ title, subtitle }) {
    return (_jsx("div", { className: "mb-3 flex items-start justify-between gap-2", children: _jsxs("div", { children: [_jsx("h3", { className: "text-lg font-semibold text-slate-900", children: title }), subtitle && _jsx("p", { className: "text-sm text-slate-500", children: subtitle })] }) }));
}
