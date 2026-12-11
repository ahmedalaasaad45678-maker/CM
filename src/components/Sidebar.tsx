import {
  Briefcase,
  Building2,
  CalendarClock,
  LayoutDashboard,
  Megaphone,
  Wallet,
} from 'lucide-react';

export type NavSection = 'dashboard' | 'employees' | 'finance' | 'marketing' | 'tasks';

interface SidebarProps {
  active: NavSection;
  onSelect: (section: NavSection) => void;
}

const ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
  { id: 'employees', label: 'مواعيد الموظفين', icon: CalendarClock },
  { id: 'finance', label: 'الحسابات والمالية', icon: Wallet },
  { id: 'marketing', label: 'التسويق والعملاء', icon: Megaphone },
  { id: 'tasks', label: 'إدارة الشغل والمهام', icon: Briefcase },
];

export function Sidebar({ active, onSelect }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <Building2 size={22} />
        </div>
        <div>
          <h1>نظام إدارة الشركة</h1>
          <p>تشغيل • مواعيد • حسابات • تسويق</p>
        </div>
      </div>

      <nav className="nav-list" aria-label="القائمة الرئيسية">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${active === item.id ? 'active' : ''}`}
              onClick={() => onSelect(item.id)}
            >
              <Icon size={19} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        قاعدة البيانات متصلة ومحفوظة تلقائياً في <code>data/company.db</code>
      </div>
    </aside>
  );
}
