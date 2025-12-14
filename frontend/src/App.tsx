import { Routes, Route } from 'react-router-dom';

import { Shell } from './components/layout/Shell';
import { Topbar } from './components/layout/Topbar';
import { CaseWorkspace } from './pages/CaseWorkspace';
import { Dashboard } from './pages/Dashboard';
import { NewCase } from './pages/NewCase';

function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Topbar />
      <Shell>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/cases/new" element={<NewCase />} />
          <Route path="/cases/:id/*" element={<CaseWorkspace />} />
        </Routes>
      </Shell>
    </div>
  );
}

export default App;
