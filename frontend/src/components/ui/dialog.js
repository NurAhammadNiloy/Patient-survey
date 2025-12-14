import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
export function DialogRoot(props) {
    return _jsx(DialogPrimitive.Root, { ...props });
}
export function DialogTrigger(props) {
    return _jsx(DialogPrimitive.Trigger, { ...props });
}
export function DialogContent({ title, description, children }) {
    return (_jsxs(DialogPrimitive.Portal, { children: [_jsx(DialogPrimitive.Overlay, { className: "fixed inset-0 bg-black/30" }), _jsxs(DialogPrimitive.Content, { className: "fixed left-1/2 top-1/2 w-[90vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-soft", children: [_jsxs("div", { className: "flex items-start justify-between gap-3", children: [_jsxs("div", { children: [_jsx(DialogPrimitive.Title, { className: "text-lg font-semibold text-slate-900", children: title }), description && _jsx(DialogPrimitive.Description, { className: "text-sm text-slate-600", children: description })] }), _jsx(DialogPrimitive.Close, { className: "text-slate-400 transition hover:text-slate-600", children: _jsx(X, { className: "h-5 w-5" }) })] }), _jsx("div", { className: "mt-4", children: children })] })] }));
}
export const DialogClose = DialogPrimitive.Close;
