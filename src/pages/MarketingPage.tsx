import { useEffect, useState, type FormEvent } from 'react';
import { Calendar, Megaphone, Plus, Target, Trash2, TrendingUp, Users } from 'lucide-react';
import { api, formatCurrency } from '../api/client';
import { Modal } from '../components/Modal';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import type { Campaign, ContentPost, Employee, Lead, MarketingOverview } from '../types';

export function MarketingPage() {
  const [data, setData] = useState<MarketingOverview | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [tab, setTab] = useState<'campaigns' | 'leads' | 'content'>('campaigns');
  const [showCampModal, setShowCampModal] = useState(false);
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [showContentModal, setShowContentModal] = useState(false);

  const [campForm, setCampForm] = useState({
    name: '',
    channel: 'فيسبوك وإنستجرام',
    owner_id: '',
    budget: '10000',
    spent: '0',
    leads_count: '0',
    conversions: '0',
    revenue_generated: '0',
    start_date: new Date().toISOString().slice(0, 10),
    end_date: '',
    status: 'active' as Campaign['status'],
  });

  const [leadForm, setLeadForm] = useState({
    name: '',
    company: '',
    phone: '',
    source: 'فيسبوك وإنستجرام',
    campaign_id: '',
    assigned_to: '',
    estimated_value: '15000',
    stage: 'new' as Lead['stage'],
    notes: '',
  });

  const [contentForm, setContentForm] = useState({
    title: '',
    platform: 'إنستجرام وريلز',
    publish_date: new Date().toISOString().slice(0, 10),
    owner_id: '',
    status: 'idea' as ContentPost['status'],
  });

  async function load() {
    const [mkt, emps] = await Promise.all([api.getMarketing(), api.getEmployees()]);
    setData(mkt);
    setEmployees(emps);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAddCampaign(e: FormEvent) {
    e.preventDefault();
    await api.createCampaign({
      ...campForm,
      owner_id: campForm.owner_id ? Number(campForm.owner_id) : null,
      budget: Number(campForm.budget) || 0,
      spent: Number(campForm.spent) || 0,
      leads_count: Number(campForm.leads_count) || 0,
      conversions: Number(campForm.conversions) || 0,
      revenue_generated: Number(campForm.revenue_generated) || 0,
    });
    setShowCampModal(false);
    setCampForm((prev) => ({ ...prev, name: '' }));
    load();
  }

  async function handleAddLead(e: FormEvent) {
    e.preventDefault();
    await api.createLead({
      ...leadForm,
      campaign_id: leadForm.campaign_id ? Number(leadForm.campaign_id) : null,
      assigned_to: leadForm.assigned_to ? Number(leadForm.assigned_to) : null,
      estimated_value: Number(leadForm.estimated_value) || 0,
    });
    setShowLeadModal(false);
    setLeadForm((prev) => ({ ...prev, name: '', company: '', phone: '', notes: '' }));
    load();
  }

  async function handleAddContent(e: FormEvent) {
    e.preventDefault();
    await api.createContentPost({
      ...contentForm,
      owner_id: contentForm.owner_id ? Number(contentForm.owner_id) : null,
    });
    setShowContentModal(false);
    setContentForm((prev) => ({ ...prev, title: '' }));
    load();
  }

  if (!data) return <div className="empty-state">جاري تحميل بيانات التسويق...</div>;

  const totalBudget = data.campaigns.reduce((s, c) => s + c.budget, 0);
  const totalSpent = data.campaigns.reduce((s, c) => s + c.spent, 0);
  const totalRevenue = data.campaigns.reduce((s, c) => s + c.revenue_generated, 0);
  const roas = totalSpent > 0 ? (totalRevenue / totalSpent).toFixed(1) : '0';

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">التسويق والعملاء المحتملين</h2>
          <p className="page-subtitle">متابعة الحملات الإعلانية، خط سير العملاء (Pipeline)، وخطة نشر المحتوى</p>
        </div>
        <div className="actions-row">
          <button type="button" className="btn btn-secondary" onClick={() => setShowContentModal(true)}>
            <Calendar size={17} /> بوست / محتوى جديد
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setShowLeadModal(true)}>
            <Users size={17} /> عميل محتمل جديد
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setShowCampModal(true)}>
            <Plus size={17} /> حملة جديدة
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard
          label="الميزانية المعتمدة"
          value={formatCurrency(totalBudget)}
          hint={`تم صرف ${formatCurrency(totalSpent)}`}
          icon={<Megaphone size={22} />}
          tone="blue"
        />
        <StatCard
          label="عائد الحملات (Revenue)"
          value={formatCurrency(totalRevenue)}
          hint={`مضاعف العائد ROAS: ${roas}x`}
          icon={<TrendingUp size={22} />}
          tone="green"
        />
        <StatCard
          label="العملاء المحتملين (Leads)"
          value={data.leads.length}
          hint={`تم التعاقد مع ${data.leads.filter((l) => l.stage === 'won').length} عملاء`}
          icon={<Target size={22} />}
          tone="purple"
        />
        <StatCard
          label="خطة المحتوى"
          value={`${data.contentPosts.length} عناصر`}
          hint={`${data.contentPosts.filter((p) => p.status === 'scheduled').length} مجدول للنشر`}
          icon={<Calendar size={22} />}
          tone="amber"
        />
      </div>

      <div className="tabs">
        <button type="button" className={`tab-btn ${tab === 'campaigns' ? 'active' : ''}`} onClick={() => setTab('campaigns')}>
          الحملات الإعلانية ({data.campaigns.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'leads' ? 'active' : ''}`} onClick={() => setTab('leads')}>
          العملاء المحتملين ({data.leads.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'content' ? 'active' : ''}`} onClick={() => setTab('content')}>
          خطة المحتوى ({data.contentPosts.length})
        </button>
      </div>

      {tab === 'campaigns' && (
        <section className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>الحملة</th>
                  <th>القناة والمسؤول</th>
                  <th>المصروف / الميزانية</th>
                  <th>العملاء / التحويلات</th>
                  <th>العائد</th>
                  <th>الحالة</th>
                  <th>حذف</th>
                </tr>
              </thead>
              <tbody>
                {data.campaigns.map((c) => {
                  const pct = c.budget > 0 ? Math.min(100, Math.round((c.spent / c.budget) * 100)) : 0;
                  return (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.name}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          بدأت {c.start_date} {c.end_date ? `• حتى ${c.end_date}` : ''}
                        </div>
                      </td>
                      <td>
                        <div>{c.channel}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{c.owner_name || 'غير محدد'}</div>
                      </td>
                      <td style={{ minWidth: 180 }}>
                        <div style={{ fontSize: '0.82rem', marginBottom: 4 }}>
                          {formatCurrency(c.spent)} / {formatCurrency(c.budget)} ({pct}%)
                        </div>
                        <div className="progress-track">
                          <div className="progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </td>
                      <td>
                        <strong>{c.leads_count}</strong> عميل • <span style={{ color: 'var(--success)' }}>{c.conversions} تعاقد</span>
                      </td>
                      <td><strong>{formatCurrency(c.revenue_generated)}</strong></td>
                      <td>
                        <select
                          className="select"
                          style={{ minWidth: 115, padding: '5px 8px' }}
                          value={c.status}
                          onChange={(e) => api.updateCampaign(c.id, { status: e.target.value as Campaign['status'] }).then(load)}
                        >
                          <option value="planned">مخططة</option>
                          <option value="active">نشطة</option>
                          <option value="paused">متوقفة</option>
                          <option value="completed">مكتملة</option>
                        </select>
                      </td>
                      <td>
                        <button type="button" className="btn btn-ghost" onClick={() => api.deleteCampaign(c.id).then(load)}>
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'leads' && (
        <section className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>العميل / الشركة</th>
                  <th>المصدر والحملة</th>
                  <th>المسؤول</th>
                  <th>القيمة المتوقعة</th>
                  <th>المرحلة</th>
                  <th>ملاحظات</th>
                  <th>حذف</th>
                </tr>
              </thead>
              <tbody>
                {data.leads.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <strong>{l.name}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {l.company || 'فرد'} {l.phone ? `• ${l.phone}` : ''}
                      </div>
                    </td>
                    <td>
                      <div>{l.source}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{l.campaign_name || 'مباشر'}</div>
                    </td>
                    <td>{l.assignee_name || 'غير محدد'}</td>
                    <td><strong>{formatCurrency(l.estimated_value)}</strong></td>
                    <td>
                      <select
                        className="select"
                        style={{ minWidth: 130, padding: '5px 8px' }}
                        value={l.stage}
                        onChange={(e) => api.updateLead(l.id, { stage: e.target.value as Lead['stage'] }).then(load)}
                      >
                        <option value="new">جديد</option>
                        <option value="contacted">تم التواصل</option>
                        <option value="proposal">عرض سعر</option>
                        <option value="won">تم التعاقد</option>
                        <option value="lost">مفقود</option>
                      </select>
                    </td>
                    <td>{l.notes || '—'}</td>
                    <td>
                      <button type="button" className="btn btn-ghost" onClick={() => api.deleteLead(l.id).then(load)}>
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

      {tab === 'content' && (
        <section className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>العنوان</th>
                  <th>المنصة</th>
                  <th>تاريخ النشر</th>
                  <th>المسؤول</th>
                  <th>الحالة</th>
                  <th>حذف</th>
                </tr>
              </thead>
              <tbody>
                {data.contentPosts.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.title}</strong></td>
                    <td><StatusBadge value={p.platform} /></td>
                    <td>{p.publish_date}</td>
                    <td>{p.owner_name || 'غير محدد'}</td>
                    <td>
                      <select
                        className="select"
                        style={{ minWidth: 130, padding: '5px 8px' }}
                        value={p.status}
                        onChange={(e) => api.updateContentPost(p.id, { status: e.target.value as ContentPost['status'] }).then(load)}
                      >
                        <option value="idea">فكرة</option>
                        <option value="in_production">قيد التنفيذ</option>
                        <option value="scheduled">مجدول للنشر</option>
                        <option value="published">تم النشر</option>
                      </select>
                    </td>
                    <td>
                      <button type="button" className="btn btn-ghost" onClick={() => api.deleteContentPost(p.id).then(load)}>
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

      <Modal title="إضافة حملة تسويقية" open={showCampModal} onClose={() => setShowCampModal(false)}>
        <form onSubmit={handleAddCampaign} className="form-grid">
          <div className="form-field full">
            <label>اسم الحملة</label>
            <input className="input" required value={campForm.name} onChange={(e) => setCampForm({ ...campForm, name: e.target.value })} />
          </div>
          <div className="form-field">
            <label>القناة</label>
            <select className="select" value={campForm.channel} onChange={(e) => setCampForm({ ...campForm, channel: e.target.value })}>
              <option value="فيسبوك وإنستجرام">فيسبوك وإنستجرام</option>
              <option value="جوجل">جوجل</option>
              <option value="تيك توك">تيك توك</option>
              <option value="لينكدإن">لينكدإن</option>
              <option value="واتساب وإيميل">واتساب وإيميل</option>
            </select>
          </div>
          <div className="form-field">
            <label>المسؤول</label>
            <select className="select" value={campForm.owner_id} onChange={(e) => setCampForm({ ...campForm, owner_id: e.target.value })}>
              <option value="">غير محدد</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>الميزانية (ج.م)</label>
            <input type="number" className="input" value={campForm.budget} onChange={(e) => setCampForm({ ...campForm, budget: e.target.value })} />
          </div>
          <div className="form-field">
            <label>تاريخ البدء</label>
            <input type="date" className="input" required value={campForm.start_date} onChange={(e) => setCampForm({ ...campForm, start_date: e.target.value })} />
          </div>
          <div className="form-field full" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowCampModal(false)}>إلغاء</button>
            <button type="submit" className="btn btn-primary">حفظ الحملة</button>
          </div>
        </form>
      </Modal>

      <Modal title="إضافة عميل محتمل (Lead)" open={showLeadModal} onClose={() => setShowLeadModal(false)}>
        <form onSubmit={handleAddLead} className="form-grid">
          <div className="form-field">
            <label>اسم العميل</label>
            <input className="input" required value={leadForm.name} onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })} />
          </div>
          <div className="form-field">
            <label>الشركة</label>
            <input className="input" value={leadForm.company} onChange={(e) => setLeadForm({ ...leadForm, company: e.target.value })} />
          </div>
          <div className="form-field">
            <label>الهاتف</label>
            <input className="input" value={leadForm.phone} onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })} />
          </div>
          <div className="form-field">
            <label>القيمة المتوقعة (ج.م)</label>
            <input type="number" className="input" value={leadForm.estimated_value} onChange={(e) => setLeadForm({ ...leadForm, estimated_value: e.target.value })} />
          </div>
          <div className="form-field">
            <label>المصدر</label>
            <input className="input" required value={leadForm.source} onChange={(e) => setLeadForm({ ...leadForm, source: e.target.value })} />
          </div>
          <div className="form-field">
            <label>المسؤول عن المتابعة</label>
            <select className="select" value={leadForm.assigned_to} onChange={(e) => setLeadForm({ ...leadForm, assigned_to: e.target.value })}>
              <option value="">غير محدد</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>
          <div className="form-field full">
            <label>ملاحظات</label>
            <input className="input" value={leadForm.notes} onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })} />
          </div>
          <div className="form-field full" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowLeadModal(false)}>إلغاء</button>
            <button type="submit" className="btn btn-primary">حفظ العميل</button>
          </div>
        </form>
      </Modal>

      <Modal title="إضافة عنصر لخطة المحتوى" open={showContentModal} onClose={() => setShowContentModal(false)}>
        <form onSubmit={handleAddContent} className="form-grid">
          <div className="form-field full">
            <label>عنوان البوست / الفيديو</label>
            <input className="input" required value={contentForm.title} onChange={(e) => setContentForm({ ...contentForm, title: e.target.value })} />
          </div>
          <div className="form-field">
            <label>المنصة</label>
            <select className="select" value={contentForm.platform} onChange={(e) => setContentForm({ ...contentForm, platform: e.target.value })}>
              <option value="إنستجرام وريلز">إنستجرام وريلز</option>
              <option value="فيسبوك">فيسبوك</option>
              <option value="لينكدإن">لينكدإن</option>
              <option value="تيك توك">تيك توك</option>
              <option value="يوتيوب">يوتيوب</option>
            </select>
          </div>
          <div className="form-field">
            <label>تاريخ النشر</label>
            <input type="date" className="input" required value={contentForm.publish_date} onChange={(e) => setContentForm({ ...contentForm, publish_date: e.target.value })} />
          </div>
          <div className="form-field full">
            <label>المسؤول</label>
            <select className="select" value={contentForm.owner_id} onChange={(e) => setContentForm({ ...contentForm, owner_id: e.target.value })}>
              <option value="">غير محدد</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>
          <div className="form-field full" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowContentModal(false)}>إلغاء</button>
            <button type="submit" className="btn btn-primary">إضافة للخطة</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
