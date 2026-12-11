import type {
  Campaign,
  ContentPost,
  DashboardData,
  Employee,
  FinanceOverview,
  Invoice,
  Lead,
  MarketingOverview,
  Project,
  ScheduleEntry,
  TaskItem,
  TasksOverview,
  Transaction,
} from '../types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'حدث خطأ غير متوقع' }));
    throw new Error(err.error || 'حدث خطأ في الاتصال بالخادم');
  }
  return res.json();
}

export const api = {
  getDashboard: () => request<DashboardData>('/api/dashboard'),

  // Employees & Schedules
  getEmployees: () => request<Employee[]>('/api/employees'),
  createEmployee: (data: Partial<Employee>) =>
    request<Employee>('/api/employees', { method: 'POST', body: JSON.stringify(data) }),
  updateEmployee: (id: number, data: Partial<Employee>) =>
    request<Employee>(`/api/employees/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteEmployee: (id: number) =>
    request<{ ok: boolean }>(`/api/employees/${id}`, { method: 'DELETE' }),

  getSchedules: (date?: string) =>
    request<ScheduleEntry[]>(date ? `/api/employees/schedules?date=${encodeURIComponent(date)}` : '/api/employees/schedules'),
  createSchedule: (data: Partial<ScheduleEntry>) =>
    request<ScheduleEntry>('/api/employees/schedules', { method: 'POST', body: JSON.stringify(data) }),
  updateSchedule: (id: number, data: Partial<ScheduleEntry>) =>
    request<ScheduleEntry>(`/api/employees/schedules/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteSchedule: (id: number) =>
    request<{ ok: boolean }>(`/api/employees/schedules/${id}`, { method: 'DELETE' }),

  // Finance
  getFinance: () => request<FinanceOverview>('/api/finance'),
  createTransaction: (data: Partial<Transaction>) =>
    request<Transaction>('/api/finance/transactions', { method: 'POST', body: JSON.stringify(data) }),
  deleteTransaction: (id: number) =>
    request<{ ok: boolean }>(`/api/finance/transactions/${id}`, { method: 'DELETE' }),
  createInvoice: (data: Partial<Invoice>) =>
    request<Invoice>('/api/finance/invoices', { method: 'POST', body: JSON.stringify(data) }),
  updateInvoiceStatus: (id: number, status: Invoice['status'], recordTransaction = false) =>
    request<Invoice>(`/api/finance/invoices/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, recordTransaction }),
    }),
  deleteInvoice: (id: number) =>
    request<{ ok: boolean }>(`/api/finance/invoices/${id}`, { method: 'DELETE' }),

  // Marketing
  getMarketing: () => request<MarketingOverview>('/api/marketing'),
  createCampaign: (data: Partial<Campaign>) =>
    request<Campaign>('/api/marketing/campaigns', { method: 'POST', body: JSON.stringify(data) }),
  updateCampaign: (id: number, data: Partial<Campaign>) =>
    request<Campaign>(`/api/marketing/campaigns/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteCampaign: (id: number) =>
    request<{ ok: boolean }>(`/api/marketing/campaigns/${id}`, { method: 'DELETE' }),
  createLead: (data: Partial<Lead>) =>
    request<Lead>('/api/marketing/leads', { method: 'POST', body: JSON.stringify(data) }),
  updateLead: (id: number, data: Partial<Lead>) =>
    request<Lead>(`/api/marketing/leads/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteLead: (id: number) =>
    request<{ ok: boolean }>(`/api/marketing/leads/${id}`, { method: 'DELETE' }),
  createContentPost: (data: Partial<ContentPost>) =>
    request<ContentPost>('/api/marketing/content', { method: 'POST', body: JSON.stringify(data) }),
  updateContentPost: (id: number, data: Partial<ContentPost>) =>
    request<ContentPost>(`/api/marketing/content/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteContentPost: (id: number) =>
    request<{ ok: boolean }>(`/api/marketing/content/${id}`, { method: 'DELETE' }),

  // Tasks & Projects
  getTasks: () => request<TasksOverview>('/api/tasks'),
  createProject: (data: Partial<Project>) =>
    request<Project>('/api/tasks/projects', { method: 'POST', body: JSON.stringify(data) }),
  deleteProject: (reqId: number) =>
    request<{ ok: boolean }>(`/api/tasks/projects/${reqId}`, { method: 'DELETE' }),
  createTask: (data: Partial<TaskItem>) =>
    request<TaskItem>('/api/tasks/items', { method: 'POST', body: JSON.stringify(data) }),
  updateTask: (id: number, data: Partial<TaskItem>) =>
    request<TaskItem>(`/api/tasks/items/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteTask: (id: number) =>
    request<{ ok: boolean }>(`/api/tasks/items/${id}`, { method: 'DELETE' }),
};

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('ar-EG', {
    maximumFractionDigits: 0,
  }).format(value) + ' ج.م';
}
