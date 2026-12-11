export interface Employee {
  id: number;
  name: string;
  role: string;
  department: string;
  phone: string;
  email: string;
  monthly_salary: number;
  shift_start: string;
  shift_end: string;
  work_days: string;
  status: 'active' | 'remote' | 'on_leave';
}

export interface ScheduleEntry {
  id: number;
  employee_id: number;
  employee_name: string;
  employee_role: string;
  department: string;
  title: string;
  entry_type: 'shift' | 'meeting' | 'leave' | 'overtime';
  schedule_date: string;
  start_time: string;
  end_time: string;
  attendance_status: 'scheduled' | 'present' | 'late' | 'absent' | 'approved_leave';
  notes: string;
}

export interface Transaction {
  id: number;
  title: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  tx_date: string;
  payment_method: string;
  status: 'completed' | 'pending';
  notes: string;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  client_or_vendor: string;
  direction: 'receivable' | 'payable';
  amount: number;
  due_date: string;
  status: 'paid' | 'pending' | 'overdue';
  notes: string;
}

export interface FinanceOverview {
  summary: {
    totalIncome: number;
    totalExpense: number;
    netProfit: number;
    totalPayroll: number;
  };
  transactions: Transaction[];
  invoices: Invoice[];
  payrollEmployees: Pick<Employee, 'id' | 'name' | 'role' | 'department' | 'monthly_salary' | 'status'>[];
}

export interface Campaign {
  id: number;
  name: string;
  channel: string;
  owner_id: number | null;
  owner_name: string | null;
  budget: number;
  spent: number;
  leads_count: number;
  conversions: number;
  revenue_generated: number;
  start_date: string;
  end_date: string;
  status: 'planned' | 'active' | 'paused' | 'completed';
}

export interface Lead {
  id: number;
  name: string;
  company: string;
  phone: string;
  source: string;
  campaign_id: number | null;
  campaign_name: string | null;
  assigned_to: number | null;
  assignee_name: string | null;
  estimated_value: number;
  stage: 'new' | 'contacted' | 'proposal' | 'won' | 'lost';
  notes: string;
}

export interface ContentPost {
  id: number;
  title: string;
  platform: string;
  publish_date: string;
  owner_id: number | null;
  owner_name: string | null;
  status: 'idea' | 'in_production' | 'scheduled' | 'published';
}

export interface MarketingOverview {
  campaigns: Campaign[];
  leads: Lead[];
  contentPosts: ContentPost[];
}

export interface Project {
  id: number;
  name: string;
  client_name: string;
  lead_id: number | null;
  lead_name: string | null;
  deadline: string;
  status: 'planning' | 'active' | 'on_hold' | 'completed';
  total_tasks: number;
  done_tasks: number;
}

export interface TaskItem {
  id: number;
  title: string;
  description: string;
  project_id: number | null;
  project_name: string | null;
  assignee_id: number | null;
  assignee_name: string | null;
  department: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'todo' | 'in_progress' | 'review' | 'done';
  due_date: string;
}

export interface TasksOverview {
  projects: Project[];
  tasks: TaskItem[];
}

export interface DashboardData {
  today: string;
  employees: {
    totalEmployees: number;
    activeCount: number;
    remoteCount: number;
    onLeaveCount: number;
    totalPayroll: number;
  };
  todaySchedules: ScheduleEntry[];
  finance: {
    totalIncome: number;
    totalExpense: number;
    netProfit: number;
    pendingReceivables: number;
    pendingPayables: number;
    overdueCount: number;
  };
  marketing: {
    totalCampaigns: number;
    activeCampaigns: number;
    totalBudget: number;
    totalSpent: number;
    totalLeads: number;
    totalCampaignRevenue: number;
    leadStages: { stage: string; count: number; value: number }[];
  };
  tasks: {
    totalTasks: number;
    todoCount: number;
    inProgressCount: number;
    reviewCount: number;
    doneCount: number;
    urgentOpenCount: number;
    urgentTasks: TaskItem[];
  };
  recentTransactions: Transaction[];
}
