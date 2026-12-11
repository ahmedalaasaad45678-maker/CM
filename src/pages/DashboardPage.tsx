import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Megaphone,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { api, formatCurrency } from '../api/client';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import type { NavSection } from '../components/Sidebar';
import type { DashboardData } from '../types';

interface DashboardPageProps {
  onNavigate: (section: NavSection) => void;
}

const STAGE_LABELS: Record<string, string> = {
  new: 'جديد',
  contacted: 'تم التواصل',
  proposal: 'عرض سعر',
  won: 'تم التعاقد',
  lost: 'مفقود',
};

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    try {
      setLoading(true);
      const res = await api.getDashboard();
      setData(res);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر تحميل البيانات');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCompleteTask(taskId: number) {
    await api.updateTask(taskId, { status: 'done' });
    load();
  }

  if (loading && !data) return <div className="empty-state">جاري تحميل لوحة التحكم...</div>;
  if (error) return <div className="empty-state">{error}</div>;
  if (!data) return null;

  const openTasks = data.tasks.todoCount + data.tasks.inProgressCount + data.tasks.reviewCount;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">نظرة عامة على الشركة</h2>
          <p className="page-subtitle">ملخص حي لمواعيد اليوم، الوضع المالي، أداء التسويق، وسير الشغل</p>
        </div>
        <div className="actions-row">
          <button type="button" className="btn btn-secondary" onClick={load}>
            تحديث البيانات
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard
          label="فريق العمل ومواعيد اليوم"
          value={`${data.employees.totalEmployees} موظف`}
          hint={`${data.todaySchedules.length} موعد مسجل اليوم • ${data.employees.remoteCount} عن بُعد`}
          icon={<Users size={22} />}
          tone="blue"
        />
        <StatCard
          label="صافي الحسابات الحالية"
          value={formatCurrency(data.finance.netProfit)}
          hint={`إيرادات ${formatCurrency(data.finance.totalIncome)} • مصروفات ${formatCurrency(data.finance.totalExpense)}`}
          icon={<Wallet size={22} />}
          tone={data.finance.netProfit >= 0 ? 'green' : 'red'}
        />
        <StatCard
          label="التسويق والعملاء (Leads)"
          value={`${data.marketing.totalLeads} عميل محتمل`}
          hint={`${data.marketing.activeCampaigns} حملات نشطة • عائد ${formatCurrency(data.marketing.totalCampaignRevenue)}`}
          icon={<Megaphone size={22} />}
          tone="purple"
        />
        <StatCard
          label="مهام الشغل الجارية"
          value={`${openTasks} مهمة مفتوحة`}
          hint={`${data.tasks.urgentOpenCount} مهام عاجلة • ${data.tasks.doneCount} مكتملة`}
          icon={<Briefcase size={22} />}
          tone="amber"
        />
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <section className="card">
          <div className="card-header">
            <h3 className="card-title">
              <CalendarClock size={19} />
              مواعيد وشيفتات اليوم ({data.today})
            </h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('employees')}>
              إدارة المواعيد <ArrowLeft size={14} />
            </button>
          </div>
          {data.todaySchedules.length === 0 ? (
            <div className="empty-state">لا توجد مواعيد مسجلة لليوم</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>الموظف</th>
                    <th>الموعد / المهمة</th>
                    <th>الوقت</th>
                    <th>الحضور</th>
                  </tr>
                </thead>
                <tbody>
                  {data.todaySchedules.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.employee_name}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{s.department}</div>
                      </td>
                      <td>
                        <div>{s.title}</div>
                        <StatusBadge value={s.entry_type} />
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {s.start_time} - {s.end_time}
                      </td>
                      <td>
                        <StatusBadge value={s.attendance_status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Briefcase size={19} />
              أولويات الشغل المفتوحة
            </h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('tasks')}>
              لوحة الشغل <ArrowLeft size={14} />
            </button>
          </div>
          {data.tasks.urgentTasks.length === 0 ? (
            <div className="empty-state">كل المهام مكتملة!</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>المهمة</th>
                    <th>المسؤول</th>
                    <th>الأولوية</th>
                    <th>إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {data.tasks.urgentTasks.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <strong>{t.title}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {t.project_name || t.department} {t.due_date ? `• تسليم ${t.due_date}` : ''}
                        </div>
                      </td>
                      <td>{t.assignee_name || 'غير محدد'}</td>
                      <td>
                        <StatusBadge value={t.priority} />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleCompleteTask(t.id)}
                          title="إنهاء المهمة"
                        >
                          <CheckCircle2 size={14} /> إنهاء
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Wallet size={19} />
              آخر الحركات المالية والالتزامات
            </h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('finance')}>
              الحسابات <ArrowLeft size={14} />
            </button>
          </div>
          <div className="actions-row" style={{ marginBottom: 14 }}>
            <span className="badge badge-green">فواتير مستحقة لنا: {formatCurrency(data.finance.pendingReceivables)}</span>
            <span className="badge badge-amber">فواتير علينا: {formatCurrency(data.finance.pendingPayables)}</span>
            {data.finance.overdueCount > 0 && (
              <span className="badge badge-red">فواتير متأخرة: {data.finance.overdueCount}</span>
            )}
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>البند</th>
                  <th>النوع</th>
                  <th>المبلغ</th>
                  <th>التاريخ</th>
                </tr>
              </thead>
              <tbody>
                {data.recentTransactions.map((tx) => (
                  <tr key={tx.id}>
                    <td>
                      <strong>{tx.title}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{tx.category}</div>
                    </td>
                    <td><StatusBadge value={tx.type} /></td>
                    <td style={{ fontWeight: 700, color: tx.type === 'income' ? 'var(--success)' : 'var(--danger)' }}>
                      {tx.type === 'income' ? '+' : '-'} {formatCurrency(tx.amount)}
                    </td>
                    <td>{tx.tx_date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h3 className="card-title">
              <TrendingUp size={19} />
              مسار عملاء التسويق والميزانية
            </h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('marketing')}>
              التسويق <ArrowLeft size={14} />
            </button>
          </div>
          <div style={{ marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: 6 }}>
              <span>المصروف من ميزانية الحملات</span>
              <strong>
                {formatCurrency(data.marketing.totalSpent)} / {formatCurrency(data.marketing.totalBudget)}
              </strong>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${Math.min(100, data.marketing.totalBudget ? Math.round((data.marketing.totalSpent / data.marketing.totalBudget) * 100) : 0)}%`,
                }}
              />
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>مرحلة العميل</th>
                  <th>العدد</th>
                  <th>القيمة المتوقعة</th>
                </tr>
              </thead>
              <tbody>
                {data.marketing.leadStages.map((st) => (
                  <tr key={st.stage}>
                    <td>
                      <StatusBadge value={st.stage} />
                      <span style={{ marginRight: 8, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        ({STAGE_LABELS[st.stage] ?? st.stage})
                      </span>
                    </td>
                    <td><strong>{st.count}</strong></td>
                    <td>{formatCurrency(st.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
