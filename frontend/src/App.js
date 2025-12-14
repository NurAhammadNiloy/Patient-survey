import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Routes, Route } from 'react-router-dom';
import { Shell } from './components/layout/Shell';
import { Topbar } from './components/layout/Topbar';
import { CaseWorkspace } from './pages/CaseWorkspace';
import { Dashboard } from './pages/Dashboard';
import { NewCase } from './pages/NewCase';
function App() {
    return (_jsxs("div", { className: "min-h-screen bg-slate-50 text-slate-900", children: [_jsx(Topbar, {}), _jsx(Shell, { children: _jsxs(Routes, { children: [_jsx(Route, { path: "/", element: _jsx(Dashboard, {}) }), _jsx(Route, { path: "/cases/new", element: _jsx(NewCase, {}) }), _jsx(Route, { path: "/cases/:id/*", element: _jsx(CaseWorkspace, {}) })] }) })] }));
}
export default App;
