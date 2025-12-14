import { jsx as _jsx } from "react/jsx-runtime";
import { cn } from '../../lib/utils';
export function Skeleton({ className }) {
    return _jsx("div", { className: cn('animate-pulse rounded-md bg-slate-200', className) });
}
