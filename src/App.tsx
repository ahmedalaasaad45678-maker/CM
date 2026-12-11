import { useState } from 'react';
import { Sidebar, type NavSection } from './components/Sidebar';
import { DashboardPage } from './pages/DashboardPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { FinancePage } from './pages/FinancePage';
import { MarketingPage } from './pages/MarketingPage';
import { TasksPage } from './pages/TasksPage';

export function App() {
  const [section, setSection] = useState<NavSection>('dashboard');

  return (
    <div className="app-shell">
      <Sidebar active={section} onSelect={setSection} />
      <main className="main-area">
        {section === 'dashboard' && <DashboardPage onNavigate={setSection} />}
        {section === 'employees' && <EmployeesPage />}
        {section === 'finance' && <FinancePage />}
        {section === 'marketing' && <MarketingPage />}
        {section === 'tasks' && <TasksPage />}
      </main>
    </div>
  );
}

export default App;
