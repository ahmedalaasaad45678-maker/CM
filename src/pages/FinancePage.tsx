import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDownLeft, ArrowUpRight, CheckCircle, FileText, Plus, Trash2, Wallet } from 'lucide-react';
import { api, formatCurrency } from '../api/client';
import { Modal } from '../components/Modal';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import type { FinanceOverview } from '../types';

export function FinancePage() {
  const [data, setData] = useState<FinanceOverview | null>(null);
  const [tab, setTab] = useState<'transactions' | 'invoices' | 'payroll'>('transactions');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [showTxModal, setShowTxModal] = useState(false);
  const [showInvModal, setShowInvModal] = useState(false);

  const [txForm, setTxForm] = useState({
    title: '',
    type: 'income' as 'income' | 'expense',
    category: 'مبيعات وخدمات',
    amount: '',
    tx_date: new Date().toISOString().slice(0, 10),
    payment_method: 'تحويل بنكي',
    notes: '',
  });

  const [invForm, setInvForm] = useState({
    invoice_number: `INV-2026-${Math.floor(100 + Math.random() * 899)}`,
    client_or_vendor: '',
    direction: 'receivable' as 'receivable' | 'payable',
    amount: '',
    due_date: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  async function load() {
    const res = await api.getFinance();
    setData(res);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAddTx(e: FormEvent) {
    e.preventDefault();
    await api.createTransaction({
      ...txForm,
      amount: Number(txForm.amount) || 0,
    });
    setShowTxModal(false);
    setTxForm({
      title: '',
      type: 'income',
      category: 'مبيعات وخدمات',
      amount: '',
      tx_date: new Date().toISOString().slice(0, 10),
      payment_method: 'تحويل بنكي',
      notes: '',
    });
    load();
  }

  async function handleAddInvoice(e: FormEvent) {
    e.preventDefault();
    await api.createInvoice({
      ...invForm,
      amount: Number(invForm.amount) || 0,
    });
    setShowInvModal(false);
    setInvForm({
      invoice_number: `INV-2026-${Math.floor(100 + Math.random() * 899)}`,
      client_or_vendor: '',
      direction: 'receivable',
      amount: '',
      due_date: new Date().toISOString().slice(0, 10),
      notes: '',
    });
    load();
  }

  async function handleMarkPaid(id: number) {
    await api.updateInvoiceStatus(id, 'paid', true);
    load();
  }

  if (!data) return <div className="empty-state">جاري تحميل الحسابات...</div>;

  const filteredTx = data.transactions.filter((tx) => typeFilter === 'all' || tx.type === typeFilter);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">الحسابات والمالية</h2>
          <p className="page-subtitle">متابعة الإيرادات والمصروفات، الفواتير المستحقة، وكشف رواتب الموظفين</p>
        </div>
        <div className="actions-row">
          <button type="button" className="btn btn-secondary" onClick={() => setShowInvModal(true)}>
            <FileText size={17} /> فاتورة جديدة
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setShowTxModal(true)}>
            <Plus size={17} /> تسجيل حركة مالية
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard
          label="إجمالي الإيرادات"
          value={formatCurrency(data.summary.totalIncome)}
          icon={<ArrowDownLeft size={22} />}
          tone="green"
        />
        <StatCard
          label="إجمالي المصروفات"
          value={formatCurrency(data.summary.totalExpense)}
          icon={<ArrowUpRight size={22} />}
          tone="red"
        />
        <StatCard
          label="صافي الخزينة"
          value={formatCurrency(data.summary.netProfit)}
          icon={<Wallet size={22} />}
          tone={data.summary.netProfit >= 0 ? 'blue' : 'red'}
        />
        <StatCard
          label="التزام الرواتب الشهري"
          value={formatCurrency(data.summary.totalPayroll)}
          hint={`${data.payrollEmployees.length} موظفين مسجلين`}
          icon={<FileText size={22} />}
          tone="purple"
        />
      </div>

      <div className="tabs">
        <button type="button" className={`tab-btn ${tab === 'transactions' ? 'active' : ''}`} onClick={() => setTab('transactions')}>
          دفتر الإيرادات والمصروفات ({data.transactions.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'invoices' ? 'active' : ''}`} onClick={() => setTab('invoices')}>
          الفواتير والتحصيل ({data.invoices.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'payroll' ? 'active' : ''}`} onClick={() => setTab('payroll')}>
          مسير الرواتب ({data.payrollEmployees.length})
        </button>
      </div>

      {tab === 'transactions' && (
        <section className="card">
          <div className="filter-bar">
            <select className="select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as 'all' | 'income' | 'expense')}>
              <option value="all">كل الحركات</option>
              <option value="income">الإيرادات فقط</option>
              <option value="expense">المصروفات فقط</option>
            </select>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>التاريخ</th>
                  <th>البيان</th>
                  <th>التصنيف</th>
                  <th>النوع</th>
                  <th>طريقة الدفع</th>
                  <th>المبلغ</th>
                  <th>حذف</th>
                </tr>
              </thead>
              <tbody>
                {filteredTx.map((tx) => (
                  <tr key={tx.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{tx.tx_date}</td>
                    <td>
                      <strong>{tx.title}</strong>
                      {tx.notes && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{tx.notes}</div>}
                    </td>
                    <td>{tx.category}</td>
                    <td><StatusBadge value={tx.type} /></td>
                    <td>{tx.payment_method}</td>
                    <td style={{ fontWeight: 800, color: tx.type === 'income' ? 'var(--success)' : 'var(--danger)' }}>
                      {tx.type === 'income' ? '+' : '-'} {formatCurrency(tx.amount)}
                    </td>
                    <td>
                      <button type="button" className="btn btn-ghost" onClick={() => api.deleteTransaction(tx.id).then(load)}>
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'invoices' && (
        <section className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>رقم الفاتورة</th>
                  <th>العميل / المورد</th>
                  <th>النوع</th>
                  <th>تاريخ الاستحقاق</th>
                  <th>المبلغ</th>
                  <th>الحالة</th>
                  <th>إجراء</th>
                </tr>
              </thead>
              <tbody>
                {data.invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td><strong>{inv.invoice_number}</strong></td>
                    <td>
                      <div>{inv.client_or_vendor}</div>
                      {inv.notes && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{inv.notes}</div>}
                    </td>
                    <td><StatusBadge value={inv.direction} /></td>
                    <td>{inv.due_date}</td>
                    <td><strong>{formatCurrency(inv.amount)}</strong></td>
                    <td><StatusBadge value={inv.status} /></td>
                    <td>
                      <div className="actions-row">
                        {inv.status !== 'paid' && (
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleMarkPaid(inv.id)}>
                            <CheckCircle size={14} /> تأكيد السداد
                          </button>
                        )}
                        <button type="button" className="btn btn-ghost" onClick={() => api.deleteInvoice(inv.id).then(load)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'payroll' && (
        <section className="card">
          <div className="card-header">
            <h3 className="card-title">كشف الرواتب الشهري المربوط بملف الموظفين</h3>
            <span className="badge badge-purple">الإجمالي: {formatCurrency(data.summary.totalPayroll)}</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>الموظف</th>
                  <th>الوظيفة</th>
                  <th>القسم</th>
                  <th>الحالة</th>
                  <th>الراتب الأساسي</th>
                </tr>
              </thead>
              <tbody>
                {data.payrollEmployees.map((emp) => (
                  <tr key={emp.id}>
                    <td><strong>{emp.name}</strong></td>
                    <td>{emp.role}</td>
                    <td>{emp.department}</td>
                    <td><StatusBadge value={emp.status} /></td>
                    <td><strong>{formatCurrency(emp.monthly_salary)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <Modal title="تسجيل حركة مالية جديدة" open={showTxModal} onClose={() => setShowTxModal(false)}>
        <form onSubmit={handleAddTx} className="form-grid">
          <div className="form-field full">
            <label>البيان / الوصف</label>
            <input className="input" required placeholder="مثال: تحصيل دفعة مشروع أو مصروف إعلانات" value={txForm.title} onChange={(e) => setTxForm({ ...txForm, title: e.target.value })} />
          </div>
          <div className="form-field">
            <label>النوع</label>
            <select className="select" value={txForm.type} onChange={(e) => setTxForm({ ...txForm, type: e.target.value as 'income' | 'expense' })}>
              <option value="income">إيراد (داخل)</option>
              <option value="expense">مصروف (خارج)</option>
            </select>
          </div>
          <div className="form-field">
            <label>التصنيف</label>
            <select className="select" value={txForm.category} onChange={(e) => setTxForm({ ...txForm, category: e.target.value })}>
              <option value="مبيعات وخدمات">مبيعات وخدمات</option>
              <option value="رواتب">رواتب</option>
              <option value="تسويق وإعلانات">تسويق وإعلانات</option>
              <option value="إيجار ومرافق">إيجار ومرافق</option>
              <option value="تشغيل ومشتريات">تشغيل ومشتريات</option>
              <option value="أخرى">أخرى</option>
            </select>
          </div>
          <div className="form-field">
            <label>المبلغ (ج.م)</label>
            <input type="number" className="input" required min="1" value={txForm.amount} onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })} />
          </div>
          <div className="form-field">
            <label>التاريخ</label>
            <input type="date" className="input" required value={txForm.tx_date} onChange={(e) => setTxForm({ ...txForm, tx_date: e.target.value })} />
          </div>
          <div className="form-field">
            <label>طريقة الدفع</label>
            <select className="select" value={txForm.payment_method} onChange={(e) => setTxForm({ ...txForm, payment_method: e.target.value })}>
              <option value="تحويل بنكي">تحويل بنكي</option>
              <option value="إنستاباي">إنستاباي</option>
              <option value="كاش">كاش</option>
              <option value="بطاقة ائتمان">بطاقة ائتمان</option>
            </select>
          </div>
          <div className="form-field">
            <label>ملاحظات</label>
            <input className="input" value={txForm.notes} onChange={(e) => setTxForm({ ...txForm, notes: e.target.value })} />
          </div>
          <div className="form-field full" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowTxModal(false)}>إلغاء</button>
            <button type="submit" className="btn btn-primary">حفظ الحركة</button>
          </div>
        </form>
      </Modal>

      <Modal title="إضافة فاتورة" open={showInvModal} onClose={() => setShowInvModal(false)}>
        <form onSubmit={handleAddInvoice} className="form-grid">
          <div className="form-field">
            <label>رقم الفاتورة</label>
            <input className="input" required value={invForm.invoice_number} onChange={(e) => setInvForm({ ...invForm, invoice_number: e.target.value })} />
          </div>
          <div className="form-field">
            <label>النوع</label>
            <select className="select" value={invForm.direction} onChange={(e) => setInvForm({ ...invForm, direction: e.target.value as 'receivable' | 'payable' })}>
              <option value="receivable">مستحق لنا (عميل)</option>
              <option value="payable">مستحق علينا (مورد)</option>
            </select>
          </div>
          <div className="form-field full">
            <label>اسم العميل أو المورد</label>
            <input className="input" required value={invForm.client_or_vendor} onChange={(e) => setInvForm({ ...invForm, client_or_vendor: e.target.value })} />
          </div>
          <div className="form-field">
            <label>المبلغ (ج.م)</label>
            <input type="number" className="input" required min="1" value={invForm.amount} onChange={(e) => setInvForm({ ...invForm, amount: e.target.value })} />
          </div>
          <div className="form-field">
            <label>تاريخ الاستحقاق</label>
            <input type="date" className="input" required value={invForm.due_date} onChange={(e) => setInvForm({ ...invForm, due_date: e.target.value })} />
          </div>
          <div className="form-field full">
            <label>ملاحظات</label>
            <input className="input" value={invForm.notes} onChange={(e) => setInvForm({ ...invForm, notes: e.target.value })} />
          </div>
          <div className="form-field full" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowInvModal(false)}>إلغاء</button>
            <button type="submit" className="btn btn-primary">حفظ الفاتورة</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
