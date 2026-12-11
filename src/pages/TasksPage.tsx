import { useEffect, useState, type FormEvent } from 'react';
import { Briefcase, FolderPlus, Plus, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import type { Employee, TaskItem, TasksOverview } from '../types';

const COLUMNS: { id: TaskItem['status']; label: string }[] = [
  { id: 'todo', label: 'قيد الانتظار' },
  { id: 'in_progress', label: 'شغالين عليه' },
  { id: 'review', label: 'مراجعة' },
  { id: 'done', label: 'تم التسليم' },
];

export function TasksPage() {
  const [data, setData] = useState<TasksOverview | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [projectFilter, setProjectFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);

  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    project_id: '',
    assignee_id: '',
    department: 'التشغيل',
    priority: 'medium' as TaskItem['priority'],
    status: 'todo' as TaskItem['status'],
    due_date: new Date().toISOString().slice(0, 10),
  });

  const [projectForm, setProjectForm] = useState({
    name: '',
    client_name: '',
    lead_id: '',
    deadline: '',
  });

  async function load() {
    const [tasksRes, empsRes] = await Promise.all([api.getTasks(), api.getEmployees()]);
    setData(tasksRes);
    setEmployees(empsRes);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAddTask(e: FormEvent) {
    e.preventDefault();
    await api.createTask({
      ...taskForm,
      project_id: taskForm.project_id ? Number(taskForm.project_id) : null,
      assignee_id: taskForm.assignee_id ? Number(taskForm.assignee_id) : null,
    });
    setShowTaskModal(false);
    setTaskForm((prev) => ({ ...prev, title: '', description: '' }));
    load();
  }

  async function handleAddProject(e: FormEvent) {
    e.preventDefault();
    await api.createProject({
      ...projectForm,
      lead_id: projectForm.lead_id ? Number(projectForm.lead_id) : null,
    });
    setShowProjectModal(false);
    setProjectForm({ name: '', client_name: '', lead_id: '', deadline: '' });
    load();
  }

  async function handleStatusChange(id: number, status: TaskItem['status']) {
    await api.updateTask(id, { status });
    load();
  }

  if (!data) return <div className="empty-state">جاري تحميل الشغل والمهام...</div>;

  const filteredTasks = data.tasks.filter((t) => {
    if (projectFilter && String(t.project_id ?? '') !== projectFilter) return false;
    if (assigneeFilter && String(t.assignee_id ?? '') !== assigneeFilter) return false;
    return true;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">إدارة الشغل والمشاريع</h2>
          <p className="page-subtitle">توزيع المهام على الفريق، متابعة نسب الإنجاز، وتسليم المشاريع في مواعيدها</p>
        </div>
        <div className="actions-row">
          <button type="button" className="btn btn-secondary" onClick={() => setShowProjectModal(true)}>
            <FolderPlus size={17} /> مشروع جديد
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setShowTaskModal(true)}>
            <Plus size={17} /> مهمة شغل جديدة
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        {data.projects.map((p) => {
          const pct = p.total_tasks > 0 ? Math.round((p.done_tasks / p.total_tasks) * 100) : 0;
          return (
            <div key={p.id} className="card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <div>
                  <strong style={{ fontSize: '0.98rem' }}>{p.name}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {p.client_name || 'داخلي'} {p.lead_name ? `• ${p.lead_name}` : ''}
                  </div>
                </div>
                <button type="button" className="btn btn-ghost" onClick={() => api.deleteProject(p.id).then(load)} title="حذف المشروع">
                  <Trash2 size={14} />
                </button>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 6 }}>
                <span>إنجاز {p.done_tasks} من {p.total_tasks} مهام</span>
                <strong>{pct}%</strong>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${pct}%` }} />
              </div>
              {p.deadline && (
                <div style={{ marginTop: 8, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  موعد التسليم: {p.deadline}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div className="filter-bar" style={{ marginBottom: 0 }}>
            <select className="select" value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)}>
              <option value="">كل المشاريع</option>
              {data.projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <select className="select" value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)}>
              <option value="">كل الموظفين</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.name}</option>
              ))}
            </select>
          </div>
          <div className="tabs" style={{ marginBottom: 0 }}>
            <button type="button" className={`tab-btn ${view === 'kanban' ? 'active' : ''}`} onClick={() => setView('kanban')}>
              لوحة كانبان
            </button>
            <button type="button" className={`tab-btn ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')}>
              عرض جدول
            </button>
          </div>
        </div>
      </div>

      {view === 'kanban' ? (
        <div className="kanban-grid">
          {COLUMNS.map((col) => {
            const items = filteredTasks.filter((t) => t.status === col.id);
            return (
              <div key={col.id} className="kanban-col">
                <div className="kanban-col-head">
                  <span>{col.label}</span>
                  <span className="badge badge-gray">{items.length}</span>
                </div>
                {items.length === 0 ? (
                  <div className="empty-state" style={{ padding: '20px 8px' }}>لا توجد مهام</div>
                ) : (
                  items.map((t) => (
                    <div key={t.id} className="task-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <StatusBadge value={t.priority} />
                        <button type="button" className="btn btn-ghost" onClick={() => api.deleteTask(t.id).then(load)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <strong style={{ display: 'block', marginBottom: 4 }}>{t.title}</strong>
                      {t.description && (
                        <p style={{ margin: '0 0 8px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                          {t.description}
                        </p>
                      )}
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                        <div><Briefcase size={12} style={{ verticalAlign: 'middle' }} /> {t.project_name || t.department}</div>
                        <div>المسؤول: {t.assignee_name || 'غير محدد'} {t.due_date ? `• ${t.due_date}` : ''}</div>
                      </div>
                      <select
                        className="select"
                        style={{ padding: '5px 8px', fontSize: '0.82rem' }}
                        value={t.status}
                        onChange={(e) => handleStatusChange(t.id, e.target.value as TaskItem['status'])}
                      >
                        {COLUMNS.map((c) => (
                          <option key={c.id} value={c.id}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <section className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>المهمة</th>
                  <th>المشروع / القسم</th>
                  <th>المسؤول</th>
                  <th>الأولوية</th>
                  <th>موعد التسليم</th>
                  <th>الحالة</th>
                  <th>حذف</th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <strong>{t.title}</strong>
                      {t.description && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{t.description}</div>}
                    </td>
                    <td>{t.project_name || t.department}</td>
                    <td>{t.assignee_name || 'غير محدد'}</td>
                    <td><StatusBadge value={t.priority} /></td>
                    <td>{t.due_date || '—'}</td>
                    <td>
                      <select
                        className="select"
                        style={{ minWidth: 130, padding: '5px 8px' }}
                        value={t.status}
                        onChange={(e) => handleStatusChange(t.id, e.target.value as TaskItem['status'])}
                      >
                        {COLUMNS.map((c) => (
                          <option key={c.id} value={c.id}>{c.label}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <button type="button" className="btn btn-ghost" onClick={() => api.deleteTask(t.id).then(load)}>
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

      <Modal title="إضافة مهمة شغل جديدة" open={showTaskModal} onClose={() => setShowTaskModal(false)}>
        <form onSubmit={handleAddTask} className="form-grid">
          <div className="form-field full">
            <label>عنوان المهمة</label>
            <input className="input" required value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
          </div>
          <div className="form-field full">
            <label>تفاصيل المهمة</label>
            <textarea className="textarea" rows={2} value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
          </div>
          <div className="form-field">
            <label>المشروع</label>
            <select className="select" value={taskForm.project_id} onChange={(e) => setTaskForm({ ...taskForm, project_id: e.target.value })}>
              <option value="">عمل عام (بدون مشروع)</option>
              {data.projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>الموظف المسؤول</label>
            <select className="select" value={taskForm.assignee_id} onChange={(e) => setTaskForm({ ...taskForm, assignee_id: e.target.value })}>
              <option value="">غير محدد</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>القسم</label>
            <select className="select" value={taskForm.department} onChange={(e) => setTaskForm({ ...taskForm, department: e.target.value })}>
              <option value="التشغيل">التشغيل</option>
              <option value="الإدارة والتشغيل">الإدارة والتشغيل</option>
              <option value="التسويق">التسويق</option>
              <option value="الحسابات">الحسابات</option>
              <option value="المبيعات">المبيعات</option>
            </select>
          </div>
          <div className="form-field">
            <label>الأولوية</label>
            <select className="select" value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as TaskItem['priority'] })}>
              <option value="low">منخفضة</option>
              <option value="medium">متوسطة</option>
              <option value="high">عالية</option>
              <option value="urgent">عاجلة</option>
            </select>
          </div>
          <div className="form-field full">
            <label>تاريخ التسليم</label>
            <input type="date" className="input" value={taskForm.due_date} onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })} />
          </div>
          <div className="form-field full" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>إلغاء</button>
            <button type="submit" className="btn btn-primary">حفظ المهمة</button>
          </div>
        </form>
      </Modal>

      <Modal title="إضافة مشروع جديد" open={showProjectModal} onClose={() => setShowProjectModal(false)}>
        <form onSubmit={handleAddProject} className="form-grid">
          <div className="form-field full">
            <label>اسم المشروع</label>
            <input className="input" required value={projectForm.name} onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })} />
          </div>
          <div className="form-field">
            <label>العميل / الجهة</label>
            <input className="input" value={projectForm.client_name} onChange={(e) => setProjectForm({ ...projectForm, client_name: e.target.value })} />
          </div>
          <div className="form-field">
            <label>قائد المشروع</label>
            <select className="select" value={projectForm.lead_id} onChange={(e) => setProjectForm({ ...projectForm, lead_id: e.target.value })}>
              <option value="">غير محدد</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>
          <div className="form-field full">
            <label>تاريخ التسليم النهائي</label>
            <input type="date" className="input" value={projectForm.deadline} onChange={(e) => setProjectForm({ ...projectForm, deadline: e.target.value })} />
          </div>
          <div className="form-field full" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowProjectModal(false)}>إلغاء</button>
            <button type="submit" className="btn btn-primary">إنشاء المشروع</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
