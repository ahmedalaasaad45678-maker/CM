import { createClient } from '@supabase/supabase-js';

const PRIORITY_RANK = { urgent: 1, high: 2, medium: 3, low: 4 };

function assertNoError(res) {
  if (res.error) {
    throw new Error(`Supabase error: ${res.error.message}`);
  }
  return res.data;
}

export function createSupabaseRepo(url, serviceRoleKey) {
  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  async function fetchEmployeesMap() {
    const rows = assertNoError(await supabase.from('employees').select('*'));
    return new Map(rows.map((e) => [e.id, e]));
  }

  return {
    provider: 'supabase',

    async getDashboard() {
      const today = new Date().toISOString().slice(0, 10);
      const [employees, schedules, transactions, invoices, campaigns, leads, projects, tasks] = await Promise.all([
        supabase.from('employees').select('*').then(assertNoError),
        supabase.from('schedules').select('*').eq('schedule_date', today).order('start_time', { ascending: true }).then(assertNoError),
        supabase.from('transactions').select('*').order('tx_date', { ascending: false }).order('id', { ascending: false }).then(assertNoError),
        supabase.from('invoices').select('*').then(assertNoError),
        supabase.from('campaigns').select('*').then(assertNoError),
        supabase.from('leads').select('*').then(assertNoError),
        supabase.from('projects').select('*').then(assertNoError),
        supabase.from('tasks').select('*').then(assertNoError),
      ]);

      const empMap = new Map(employees.map((e) => [e.id, e]));
      const projMap = new Map(projects.map((p) => [p.id, p]));

      const empStats = {
        totalEmployees: employees.length,
        activeCount: employees.filter((e) => e.status === 'active').length,
        remoteCount: employees.filter((e) => e.status === 'remote').length,
        onLeaveCount: employees.filter((e) => e.status === 'on_leave').length,
        totalPayroll: employees.reduce((s, e) => s + (Number(e.monthly_salary) || 0), 0),
      };

      const todaySchedules = schedules.map((s) => {
        const emp = empMap.get(s.employee_id);
        return {
          ...s,
          employee_name: emp?.name ?? '',
          employee_role: emp?.role ?? '',
          department: emp?.department ?? '',
        };
      });

      const totalIncome = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
      const totalExpense = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);

      const pendingReceivables = invoices
        .filter((i) => i.direction === 'receivable' && i.status !== 'paid')
        .reduce((s, i) => s + Number(i.amount), 0);
      const pendingPayables = invoices
        .filter((i) => i.direction === 'payable' && i.status !== 'paid')
        .reduce((s, i) => s + Number(i.amount), 0);
      const overdueCount = invoices.filter((i) => i.status === 'overdue').length;

      const stageGroups = new Map();
      for (const l of leads) {
        const prev = stageGroups.get(l.stage) ?? { stage: l.stage, count: 0, value: 0 };
        prev.count += 1;
        prev.value += Number(l.estimated_value) || 0;
        stageGroups.set(l.stage, prev);
      }

      const urgentTasks = tasks
        .filter((t) => t.status !== 'done')
        .sort((a, b) => (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9) || String(a.due_date).localeCompare(String(b.due_date)))
        .slice(0, 6)
        .map((t) => ({
          ...t,
          assignee_name: empMap.get(t.assignee_id)?.name ?? null,
          project_name: projMap.get(t.project_id)?.name ?? null,
        }));

      return {
        today,
        employees: empStats,
        todaySchedules,
        finance: {
          totalIncome,
          totalExpense,
          netProfit: totalIncome - totalExpense,
          pendingReceivables,
          pendingPayables,
          overdueCount,
        },
        marketing: {
          totalCampaigns: campaigns.length,
          activeCampaigns: campaigns.filter((c) => c.status === 'active').length,
          totalBudget: campaigns.reduce((s, c) => s + Number(c.budget), 0),
          totalSpent: campaigns.reduce((s, c) => s + Number(c.spent), 0),
          totalLeads: campaigns.reduce((s, c) => s + Number(c.leads_count), 0),
          totalCampaignRevenue: campaigns.reduce((s, c) => s + Number(c.revenue_generated), 0),
          leadStages: Array.from(stageGroups.values()),
        },
        tasks: {
          totalTasks: tasks.length,
          todoCount: tasks.filter((t) => t.status === 'todo').length,
          inProgressCount: tasks.filter((t) => t.status === 'in_progress').length,
          reviewCount: tasks.filter((t) => t.status === 'review').length,
          doneCount: tasks.filter((t) => t.status === 'done').length,
          urgentOpenCount: tasks.filter((t) => t.priority === 'urgent' && t.status !== 'done').length,
          urgentTasks,
        },
        recentTransactions: transactions.slice(0, 5),
      };
    },

    async listEmployees() {
      return assertNoError(await supabase.from('employees').select('*').order('id', { ascending: false }));
    },

    async createEmployee(body) {
      return assertNoError(
        await supabase
          .from('employees')
          .insert({
            name: body.name,
            role: body.role,
            department: body.department,
            phone: body.phone ?? '',
            email: body.email ?? '',
            monthly_salary: Number(body.monthly_salary) || 0,
            shift_start: body.shift_start ?? '09:00',
            shift_end: body.shift_end ?? '17:00',
            work_days: body.work_days ?? 'الأحد - الخميس',
            status: body.status ?? 'active',
          })
          .select()
          .single()
      );
    },

    async updateEmployee(id, body) {
      const patch = {};
      for (const f of ['name', 'role', 'department', 'phone', 'email', 'monthly_salary', 'shift_start', 'shift_end', 'work_days', 'status']) {
        if (body[f] !== undefined) patch[f] = f === 'monthly_salary' ? Number(body[f]) || 0 : body[f];
      }
      const { data, error } = await supabase.from('employees').update(patch).eq('id', id).select().maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },

    async deleteEmployee(id) {
      const rows = assertNoError(await supabase.from('employees').delete().eq('id', id).select('id'));
      return rows.length > 0;
    },

    async listSchedules(date) {
      let q = supabase.from('schedules').select('*').order('schedule_date', { ascending: true }).order('start_time', { ascending: true });
      if (date) q = q.eq('schedule_date', date);
      const [schedules, empMap] = await Promise.all([q.then(assertNoError), fetchEmployeesMap()]);
      return schedules.map((s) => {
        const emp = empMap.get(s.employee_id);
        return { ...s, employee_name: emp?.name ?? '', employee_role: emp?.role ?? '', department: emp?.department ?? '' };
      });
    },

    async createSchedule(body) {
      const created = assertNoError(
        await supabase
          .from('schedules')
          .insert({
            employee_id: Number(body.employee_id),
            title: body.title,
            entry_type: body.entry_type ?? 'shift',
            schedule_date: body.schedule_date,
            start_time: body.start_time,
            end_time: body.end_time,
            attendance_status: body.attendance_status ?? 'scheduled',
            notes: body.notes ?? '',
          })
          .select()
          .single()
      );
      const emp = assertNoError(await supabase.from('employees').select('name,role,department').eq('id', created.employee_id).maybeSingle());
      return { ...created, employee_name: emp?.name ?? '', employee_role: emp?.role ?? '', department: emp?.department ?? '' };
    },

    async updateSchedule(id, body) {
      const patch = {};
      for (const f of ['employee_id', 'title', 'entry_type', 'schedule_date', 'start_time', 'end_time', 'attendance_status', 'notes']) {
        if (body[f] !== undefined) patch[f] = f === 'employee_id' ? Number(body[f]) : body[f];
      }
      const { data, error } = await supabase.from('schedules').update(patch).eq('id', id).select().maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return null;
      const emp = assertNoError(await supabase.from('employees').select('name,role,department').eq('id', data.employee_id).maybeSingle());
      return { ...data, employee_name: emp?.name ?? '', employee_role: emp?.role ?? '', department: emp?.department ?? '' };
    },

    async deleteSchedule(id) {
      const rows = assertNoError(await supabase.from('schedules').delete().eq('id', id).select('id'));
      return rows.length > 0;
    },

    async getFinanceOverview() {
      const [transactions, invoices, payrollEmployees] = await Promise.all([
        supabase.from('transactions').select('*').order('tx_date', { ascending: false }).order('id', { ascending: false }).then(assertNoError),
        supabase.from('invoices').select('*').order('due_date', { ascending: true }).order('id', { ascending: false }).then(assertNoError),
        supabase.from('employees').select('id,name,role,department,monthly_salary,status').order('monthly_salary', { ascending: false }).then(assertNoError),
      ]);
      const totalIncome = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
      const totalExpense = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
      const totalPayroll = payrollEmployees.reduce((s, e) => s + (Number(e.monthly_salary) || 0), 0);
      return {
        summary: { totalIncome, totalExpense, netProfit: totalIncome - totalExpense, totalPayroll },
        transactions,
        invoices,
        payrollEmployees,
      };
    },

    async createTransaction(body) {
      return assertNoError(
        await supabase
          .from('transactions')
          .insert({
            title: body.title,
            type: body.type,
            category: body.category,
            amount: Number(body.amount),
            tx_date: body.tx_date,
            payment_method: body.payment_method ?? 'تحويل بنكي',
            status: body.status ?? 'completed',
            notes: body.notes ?? '',
          })
          .select()
          .single()
      );
    },

    async deleteTransaction(id) {
      const rows = assertNoError(await supabase.from('transactions').delete().eq('id', id).select('id'));
      return rows.length > 0;
    },

    async createInvoice(body) {
      return assertNoError(
        await supabase
          .from('invoices')
          .insert({
            invoice_number: body.invoice_number,
            client_or_vendor: body.client_or_vendor,
            direction: body.direction,
            amount: Number(body.amount),
            due_date: body.due_date,
            status: body.status ?? 'pending',
            notes: body.notes ?? '',
          })
          .select()
          .single()
      );
    },

    async updateInvoiceStatus(id, status, recordTransaction) {
      const existing = assertNoError(await supabase.from('invoices').select('*').eq('id', id).maybeSingle());
      if (!existing) return null;
      const nextStatus = status ?? existing.status;
      const updated = assertNoError(await supabase.from('invoices').update({ status: nextStatus }).eq('id', id).select().single());
      if (recordTransaction && nextStatus === 'paid' && existing.status !== 'paid') {
        const today = new Date().toISOString().slice(0, 10);
        assertNoError(
          await supabase.from('transactions').insert({
            title: `سداد فاتورة ${existing.invoice_number} - ${existing.client_or_vendor}`,
            type: existing.direction === 'receivable' ? 'income' : 'expense',
            category: existing.direction === 'receivable' ? 'مبيعات وخدمات' : 'تشغيل ومشتريات',
            amount: Number(existing.amount),
            tx_date: today,
            payment_method: 'تحويل بنكي',
            status: 'completed',
            notes: 'تم التسجيل تلقائياً من الفواتير',
          })
        );
      }
      return updated;
    },

    async deleteInvoice(id) {
      const rows = assertNoError(await supabase.from('invoices').delete().eq('id', id).select('id'));
      return rows.length > 0;
    },

    async getMarketingOverview() {
      const [campaigns, leads, contentPosts, empMap] = await Promise.all([
        supabase.from('campaigns').select('*').order('id', { ascending: false }).then(assertNoError),
        supabase.from('leads').select('*').order('id', { ascending: false }).then(assertNoError),
        supabase.from('content_posts').select('*').order('publish_date', { ascending: true }).order('id', { ascending: false }).then(assertNoError),
        fetchEmployeesMap(),
      ]);
      const campMap = new Map(campaigns.map((c) => [c.id, c]));
      return {
        campaigns: campaigns.map((c) => ({ ...c, owner_name: empMap.get(c.owner_id)?.name ?? null })),
        leads: leads.map((l) => ({
          ...l,
          campaign_name: campMap.get(l.campaign_id)?.name ?? null,
          assignee_name: empMap.get(l.assigned_to)?.name ?? null,
        })),
        contentPosts: contentPosts.map((p) => ({ ...p, owner_name: empMap.get(p.owner_id)?.name ?? null })),
      };
    },

    async createCampaign(body) {
      const created = assertNoError(
        await supabase
          .from('campaigns')
          .insert({
            name: body.name,
            channel: body.channel,
            owner_id: body.owner_id ? Number(body.owner_id) : null,
            budget: Number(body.budget) || 0,
            spent: Number(body.spent) || 0,
            leads_count: Number(body.leads_count) || 0,
            conversions: Number(body.conversions) || 0,
            revenue_generated: Number(body.revenue_generated) || 0,
            start_date: body.start_date,
            end_date: body.end_date ?? '',
            status: body.status ?? 'active',
          })
          .select()
          .single()
      );
      const owner = created.owner_id ? assertNoError(await supabase.from('employees').select('name').eq('id', created.owner_id).maybeSingle()) : null;
      return { ...created, owner_name: owner?.name ?? null };
    },

    async updateCampaign(id, body) {
      const numFields = new Set(['budget', 'spent', 'leads_count', 'conversions', 'revenue_generated']);
      const patch = {};
      for (const k of ['name', 'channel', 'owner_id', 'budget', 'spent', 'leads_count', 'conversions', 'revenue_generated', 'start_date', 'end_date', 'status']) {
        if (body[k] !== undefined) {
          if (k === 'owner_id') patch[k] = body[k] ? Number(body[k]) : null;
          else if (numFields.has(k)) patch[k] = Number(body[k]) || 0;
          else patch[k] = body[k];
        }
      }
      const { data, error } = await supabase.from('campaigns').update(patch).eq('id', id).select().maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return null;
      const owner = data.owner_id ? assertNoError(await supabase.from('employees').select('name').eq('id', data.owner_id).maybeSingle()) : null;
      return { ...data, owner_name: owner?.name ?? null };
    },

    async deleteCampaign(id) {
      const rows = assertNoError(await supabase.from('campaigns').delete().eq('id', id).select('id'));
      return rows.length > 0;
    },

    async createLead(body) {
      const created = assertNoError(
        await supabase
          .from('leads')
          .insert({
            name: body.name,
            company: body.company ?? '',
            phone: body.phone ?? '',
            source: body.source,
            campaign_id: body.campaign_id ? Number(body.campaign_id) : null,
            assigned_to: body.assigned_to ? Number(body.assigned_to) : null,
            estimated_value: Number(body.estimated_value) || 0,
            stage: body.stage ?? 'new',
            notes: body.notes ?? '',
          })
          .select()
          .single()
      );
      const [camp, emp] = await Promise.all([
        created.campaign_id ? supabase.from('campaigns').select('name').eq('id', created.campaign_id).maybeSingle().then(assertNoError) : null,
        created.assigned_to ? supabase.from('employees').select('name').eq('id', created.assigned_to).maybeSingle().then(assertNoError) : null,
      ]);
      return { ...created, campaign_name: camp?.name ?? null, assignee_name: emp?.name ?? null };
    },

    async updateLead(id, body) {
      const patch = {};
      if (body.stage !== undefined) patch.stage = body.stage;
      if (body.notes !== undefined) patch.notes = body.notes;
      if (body.estimated_value !== undefined) patch.estimated_value = Number(body.estimated_value) || 0;
      const { data, error } = await supabase.from('leads').update(patch).eq('id', id).select().maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return null;
      const [camp, emp] = await Promise.all([
        data.campaign_id ? supabase.from('campaigns').select('name').eq('id', data.campaign_id).maybeSingle().then(assertNoError) : null,
        data.assigned_to ? supabase.from('employees').select('name').eq('id', data.assigned_to).maybeSingle().then(assertNoError) : null,
      ]);
      return { ...data, campaign_name: camp?.name ?? null, assignee_name: emp?.name ?? null };
    },

    async deleteLead(id) {
      const rows = assertNoError(await supabase.from('leads').delete().eq('id', id).select('id'));
      return rows.length > 0;
    },

    async createContentPost(body) {
      const created = assertNoError(
        await supabase
          .from('content_posts')
          .insert({
            title: body.title,
            platform: body.platform,
            publish_date: body.publish_date,
            owner_id: body.owner_id ? Number(body.owner_id) : null,
            status: body.status ?? 'idea',
          })
          .select()
          .single()
      );
      const owner = created.owner_id ? assertNoError(await supabase.from('employees').select('name').eq('id', created.owner_id).maybeSingle()) : null;
      return { ...created, owner_name: owner?.name ?? null };
    },

    async updateContentPost(id, body) {
      const { data, error } = await supabase.from('content_posts').update({ status: body.status }).eq('id', id).select().maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return null;
      const owner = data.owner_id ? assertNoError(await supabase.from('employees').select('name').eq('id', data.owner_id).maybeSingle()) : null;
      return { ...data, owner_name: owner?.name ?? null };
    },

    async deleteContentPost(id) {
      const rows = assertNoError(await supabase.from('content_posts').delete().eq('id', id).select('id'));
      return rows.length > 0;
    },

    async getTasksOverview() {
      const [projects, tasks, empMap] = await Promise.all([
        supabase.from('projects').select('*').order('id', { ascending: false }).then(assertNoError),
        supabase.from('tasks').select('*').order('id', { ascending: false }).then(assertNoError),
        fetchEmployeesMap(),
      ]);
      const projMap = new Map(projects.map((p) => [p.id, p]));
      const enrichedProjects = projects.map((p) => {
        const projectTasks = tasks.filter((t) => t.project_id === p.id);
        return {
          ...p,
          lead_name: empMap.get(p.lead_id)?.name ?? null,
          total_tasks: projectTasks.length,
          done_tasks: projectTasks.filter((t) => t.status === 'done').length,
        };
      });
      const enrichedTasks = tasks
        .map((t) => ({
          ...t,
          assignee_name: empMap.get(t.assignee_id)?.name ?? null,
          project_name: projMap.get(t.project_id)?.name ?? null,
        }))
        .sort((a, b) => (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9) || b.id - a.id);

      return { projects: enrichedProjects, tasks: enrichedTasks };
    },

    async createProject(body) {
      const created = assertNoError(
        await supabase
          .from('projects')
          .insert({
            name: body.name,
            client_name: body.client_name ?? '',
            lead_id: body.lead_id ? Number(body.lead_id) : null,
            deadline: body.deadline ?? '',
            status: body.status ?? 'active',
          })
          .select()
          .single()
      );
      const lead = created.lead_id ? assertNoError(await supabase.from('employees').select('name').eq('id', created.lead_id).maybeSingle()) : null;
      return { ...created, lead_name: lead?.name ?? null, total_tasks: 0, done_tasks: 0 };
    },

    async deleteProject(id) {
      const rows = assertNoError(await supabase.from('projects').delete().eq('id', id).select('id'));
      return rows.length > 0;
    },

    async createTask(body) {
      const created = assertNoError(
        await supabase
          .from('tasks')
          .insert({
            title: body.title,
            description: body.description ?? '',
            project_id: body.project_id ? Number(body.project_id) : null,
            assignee_id: body.assignee_id ? Number(body.assignee_id) : null,
            department: body.department ?? 'التشغيل',
            priority: body.priority ?? 'medium',
            status: body.status ?? 'todo',
            due_date: body.due_date ?? '',
          })
          .select()
          .single()
      );
      const [emp, proj] = await Promise.all([
        created.assignee_id ? supabase.from('employees').select('name').eq('id', created.assignee_id).maybeSingle().then(assertNoError) : null,
        created.project_id ? supabase.from('projects').select('name').eq('id', created.project_id).maybeSingle().then(assertNoError) : null,
      ]);
      return { ...created, assignee_name: emp?.name ?? null, project_name: proj?.name ?? null };
    },

    async updateTask(id, body) {
      const patch = {};
      for (const f of ['title', 'description', 'project_id', 'assignee_id', 'department', 'priority', 'status', 'due_date']) {
        if (body[f] !== undefined) patch[f] = (f === 'project_id' || f === 'assignee_id') ? (body[f] ? Number(body[f]) : null) : body[f];
      }
      const { data, error } = await supabase.from('tasks').update(patch).eq('id', id).select().maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return null;
      const [emp, proj] = await Promise.all([
        data.assignee_id ? supabase.from('employees').select('name').eq('id', data.assignee_id).maybeSingle().then(assertNoError) : null,
        data.project_id ? supabase.from('projects').select('name').eq('id', data.project_id).maybeSingle().then(assertNoError) : null,
      ]);
      return { ...data, assignee_name: emp?.name ?? null, project_name: proj?.name ?? null };
    },

    async deleteTask(id) {
      const rows = assertNoError(await supabase.from('tasks').delete().eq('id', id).select('id'));
      return rows.length > 0;
    },
  };
}
