import { useEffect, useState, type FormEvent } from 'react';
import { CalendarPlus, Clock, Trash2, UserPlus, Users } from 'lucide-react';
import { api, formatCurrency } from '../api/client';
import { Modal } from '../components/Modal';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import type { Employee, ScheduleEntry } from '../types';

export function EmployeesPage() {
  const [tab, setTab] = useState<'schedules' | 'directory'>('schedules');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [schedules, setSchedules] = useState<ScheduleEntry[]>([]);
  const [dateFilter, setDateFilter] = useState('');
  const [empFilter, setEmpFilter] = useState('');
  const [showEmpModal, setShowEmpModal] = useState(false);
  const [showSchedModal, setShowSchedModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const [empForm, setEmpForm] = useState({
    name: '',
    role: '',
    department: 'التشغيل',
    phone: '',
    email: '',
    monthly_salary: '10000',
    shift_start: '09:00',
    shift_end: '17:00',
    work_days: 'الأحد - الخميس',
    status: 'active' as Employee['status'],
  });

  const [schedForm, setSchedForm] = useState({
    employee_id: '',
    title: '',
    entry_type: 'shift' as ScheduleEntry['entry_type'],
    schedule_date: new Date().toISOString().slice(0, 10),
    start_time: '09:00',
    end_time: '17:00',
    attendance_status: 'scheduled' as ScheduleEntry['attendance_status'],
    notes: '',
  });

  async function load() {
    setLoading(true);
    const [emps, scheds] = await Promise.all([api.getEmployees(), api.getSchedules()]);
    setEmployees(emps);
    setSchedules(scheds);
    if (!schedForm.employee_id && emps.length > 0) {
      setSchedForm((prev) => ({ ...prev, employee_id: String(emps[0].id) }));
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAddEmployee(e: FormEvent) {
    e.preventDefault();
    await api.createEmployee({
      ...empForm,
      monthly_salary: Number(empForm.monthly_salary) || 0,
    });
    setShowEmpModal(false);
    setEmpForm({
      name: '',
      role: '',
      department: 'التشغيل',
      phone: '',
      email: '',
      monthly_salary: '10000',
      shift_start: '09:00',
      shift_end: '17:00',
      work_days: 'الأحد - الخميس',
      status: 'active',
    });
    load();
  }

  async function handleAddSchedule(e: FormEvent) {
    e.preventDefault();
    await api.createSchedule({
      ...schedForm,
      employee_id: Number(schedForm.employee_id),
    });
    setShowSchedModal(false);
    setSchedForm((prev) => ({ ...prev, title: '', notes: '' }));
    load();
  }

  async function handleAttendanceChange(id: number, attendance_status: ScheduleEntry['attendance_status']) {
    await api.updateSchedule(id, { attendance_status });
    load();
  }

  async function handleEmployeeStatus(id: number, status: Employee['status']) {
    await api.updateEmployee(id, { status });
    load();
  }

  async function handleDeleteSchedule(id: number) {
    await api.deleteSchedule(id);
    load();
  }

  async function handleDeleteEmployee(id: number) {
    await api.deleteEmployee(id);
    load();
  }

  const today = new Date().toISOString().slice(0, 10);
  const todayCount = schedules.filter((s) => s.schedule_date === today).length;
  const presentToday = schedules.filter((s) => s.schedule_date === today && s.attendance_status === 'present').length;
  const filteredSchedules = schedules.filter((s) => {
    if (dateFilter && s.schedule_date !== dateFilter) return false;
    if (empFilter && String(s.employee_id) !== empFilter) return false;
    return true;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">مواعيد الموظفين والحضور</h2>
          <p className="page-subtitle">تنظيم الشيفتات، الاجتماعات، الإجازات، ومتابعة التزام الفريق بالمواعيد</p>
        </div>
        <div className="actions-row">
          <button type="button" className="btn btn-secondary" onClick={() => setShowEmpModal(true)}>
            <UserPlus size={17} /> موظف جديد
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setShowSchedModal(true)}>
            <CalendarPlus size={17} /> إضافة موعد / شيفت
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard
          label="إجمالي الموظفين"
          value={employees.length}
          hint={`${employees.filter((e) => e.status === 'active').length} بالمقر • ${employees.filter((e) => e.status === 'remote').length} عن بُعد`}
          icon={<Users size={22} />}
          tone="blue"
        />
        <StatCard
          label="مواعيد اليوم"
          value={todayCount}
          hint={`حضر فعلياً: ${presentToday}`}
          icon={<Clock size={22} />}
          tone="green"
        />
        <StatCard
          label="إجمالي الرواتب الشهرية"
          value={formatCurrency(employees.reduce((s, e) => s + e.monthly_salary, 0))}
          hint="مرتبط تلقائياً بقسم الحسابات"
          icon={<Users size={22} />}
          tone="purple"
        />
      </div>

      <div className="tabs">
        <button type="button" className={`tab-btn ${tab === 'schedules' ? 'active' : ''}`} onClick={() => setTab('schedules')}>
          جدول المواعيد والشيفتات ({schedules.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'directory' ? 'active' : ''}`} onClick={() => setTab('directory')}>
          دليل الموظفين وساعات العمل ({employees.length})
        </button>
      </div>

      {loading ? (
        <div className="empty-state">جاري تحميل بيانات الموظفين...</div>
      ) : tab === 'schedules' ? (
        <section className="card">
          <div className="filter-bar">
            <input
              type="date"
              className="input"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="تصفية بالتاريخ"
            />
            <select className="select" value={empFilter} onChange={(e) => setEmpFilter(e.target.value)}>
              <option value="">كل الموظفين</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.name}</option>
              ))}
            </select>
            {(dateFilter || empFilter) && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setDateFilter('');
                  setEmpFilter('');
                }}
              >
                إظهار الكل
              </button>
            )}
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>التاريخ</th>
                  <th>الموظف</th>
                  <th>العنوان / النوع</th>
                  <th>الوقت</th>
                  <th>حالة الحضور</th>
                  <th>ملاحظات</th>
                  <th>حذف</th>
                </tr>
              </thead>
              <tbody>
                {filteredSchedules.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="empty-state">لا توجد مواعيد مطابقة للفلتر</td>
                  </tr>
                ) : (
                  filteredSchedules.map((s) => (
                    <tr key={s.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{s.schedule_date}</td>
                      <td>
                        <strong>{s.employee_name}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{s.department}</div>
                      </td>
                      <td>
                        <div>{s.title}</div>
                        <StatusBadge value={s.entry_type} />
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>{s.start_time} - {s.end_time}</td>
                      <td>
                        <select
                          className="select"
                          style={{ minWidth: 135, padding: '5px 8px' }}
                          value={s.attendance_status}
                          onChange={(e) => handleAttendanceChange(s.id, e.target.value as ScheduleEntry['attendance_status'])}
                        >
                          <option value="scheduled">مجدول</option>
                          <option value="present">حاضر</option>
                          <option value="late">متأخر</option>
                          <option value="absent">غائب</option>
                          <option value="approved_leave">إجازة معتمدة</option>
                        </select>
                      </td>
                      <td>{s.notes || '—'}</td>
                      <td>
                        <button type="button" className="btn btn-ghost" onClick={() => handleDeleteSchedule(s.id)}>
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>الموظف</th>
                  <th>القسم</th>
                  <th>مواعيد العمل الثابتة</th>
                  <th>أيام العمل</th>
                  <th>الراتب الشهري</th>
                  <th>الحالة</th>
                  <th>حذف</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => (
                  <tr key={emp.id}>
                    <td>
                      <strong>{emp.name}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {emp.role} {emp.phone ? `• ${emp.phone}` : ''}
                      </div>
                    </td>
                    <td>{emp.department}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{emp.shift_start} - {emp.shift_end}</td>
                    <td>{emp.work_days}</td>
                    <td><strong>{formatCurrency(emp.monthly_salary)}</strong></td>
                    <td>
                      <select
                        className="select"
                        style={{ minWidth: 120, padding: '5px 8px' }}
                        value={emp.status}
                        onChange={(e) => handleEmployeeStatus(emp.id, e.target.value as Employee['status'])}
                      >
                        <option value="active">نشط بالمقر</option>
                        <option value="remote">عن بُعد</option>
                        <option value="on_leave">إجازة</option>
                      </select>
                    </td>
                    <td>
                      <button type="button" className="btn btn-ghost" onClick={() => handleDeleteEmployee(emp.id)}>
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

      <Modal title="إضافة موظف جديد" open={showEmpModal} onClose={() => setShowEmpModal(false)}>
        <form onSubmit={handleAddEmployee} className="form-grid">
          <div className="form-field">
            <label>الاسم بالكامل</label>
            <input className="input" required value={empForm.name} onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })} />
          </div>
          <div className="form-field">
            <label>المسمى الوظيفي</label>
            <input className="input" required value={empForm.role} onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })} />
          </div>
          <div className="form-field">
            <label>القسم</label>
            <select className="select" value={empForm.department} onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })}>
              <option value="الإدارة والتشغيل">الإدارة والتشغيل</option>
              <option value="التسويق">التسويق</option>
              <option value="الحسابات">الحسابات</option>
              <option value="المبيعات">المبيعات</option>
              <option value="التشغيل">التشغيل</option>
            </select>
          </div>
          <div className="form-field">
            <label>الراتب الشهري (ج.م)</label>
            <input type="number" className="input" value={empForm.monthly_salary} onChange={(e) => setEmpForm({ ...empForm, monthly_salary: e.target.value })} />
          </div>
          <div className="form-field">
            <label>بداية الشيفت</label>
            <input type="time" className="input" value={empForm.shift_start} onChange={(e) => setEmpForm({ ...empForm, shift_start: e.target.value })} />
          </div>
          <div className="form-field">
            <label>نهاية الشيفت</label>
            <input type="time" className="input" value={empForm.shift_end} onChange={(e) => setEmpForm({ ...empForm, shift_end: e.target.value })} />
          </div>
          <div className="form-field">
            <label>رقم الهاتف</label>
            <input className="input" value={empForm.phone} onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })} />
          </div>
          <div className="form-field">
            <label>أيام العمل</label>
            <input className="input" value={empForm.work_days} onChange={(e) => setEmpForm({ ...empForm, work_days: e.target.value })} />
          </div>
          <div className="form-field full" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowEmpModal(false)}>إلغاء</button>
            <button type="submit" className="btn btn-primary">حفظ الموظف</button>
          </div>
        </form>
      </Modal>

      <Modal title="إضافة موعد أو شيفت لموظف" open={showSchedModal} onClose={() => setShowSchedModal(false)}>
        <form onSubmit={handleAddSchedule} className="form-grid">
          <div className="form-field">
            <label>الموظف</label>
            <select className="select" required value={schedForm.employee_id} onChange={(e) => setSchedForm({ ...schedForm, employee_id: e.target.value })}>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.name} ({emp.department})</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>نوع الموعد</label>
            <select className="select" value={schedForm.entry_type} onChange={(e) => setSchedForm({ ...schedForm, entry_type: e.target.value as ScheduleEntry['entry_type'] })}>
              <option value="shift">شيفت عمل</option>
              <option value="meeting">اجتماع</option>
              <option value="leave">إجازة</option>
              <option value="overtime">عمل إضافي</option>
            </select>
          </div>
          <div className="form-field full">
            <label>عنوان الموعد</label>
            <input className="input" required placeholder="مثال: شيفت مسائي أو اجتماع عميل" value={schedForm.title} onChange={(e) => setSchedForm({ ...schedForm, title: e.target.value })} />
          </div>
          <div className="form-field">
            <label>التاريخ</label>
            <input type="date" className="input" required value={schedForm.schedule_date} onChange={(e) => setSchedForm({ ...schedForm, schedule_date: e.target.value })} />
          </div>
          <div className="form-field">
            <label>حالة الحضور</label>
            <select className="select" value={schedForm.attendance_status} onChange={(e) => setSchedForm({ ...schedForm, attendance_status: e.target.value as ScheduleEntry['attendance_status'] })}>
              <option value="scheduled">مجدول</option>
              <option value="present">حاضر</option>
              <option value="approved_leave">إجازة معتمدة</option>
            </select>
          </div>
          <div className="form-field">
            <label>من الساعة</label>
            <input type="time" className="input" required value={schedForm.start_time} onChange={(e) => setSchedForm({ ...schedForm, start_time: e.target.value })} />
          </div>
          <div className="form-field">
            <label>إلى الساعة</label>
            <input type="time" className="input" required value={schedForm.end_time} onChange={(e) => setSchedForm({ ...schedForm, end_time: e.target.value })} />
          </div>
          <div className="form-field full">
            <label>ملاحظات</label>
            <input className="input" value={schedForm.notes} onChange={(e) => setSchedForm({ ...schedForm, notes: e.target.value })} />
          </div>
          <div className="form-field full" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowSchedModal(false)}>إلغاء</button>
            <button type="submit" className="btn btn-primary">حفظ الموعد</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
