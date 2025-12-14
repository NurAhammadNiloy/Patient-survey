import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
export function Tooltip({ content, children }) {
    return (_jsx(TooltipPrimitive.Provider, { delayDuration: 150, children: _jsxs(TooltipPrimitive.Root, { children: [_jsx(TooltipPrimitive.Trigger, { asChild: true, children: children }), _jsx(TooltipPrimitive.Portal, { children: _jsxs(TooltipPrimitive.Content, { className: "rounded-lg bg-slate-900 px-2 py-1 text-xs text-white shadow-lg", sideOffset: 6, children: [content, _jsx(TooltipPrimitive.Arrow, { className: "fill-slate-900" })] }) })] }) }));
}
