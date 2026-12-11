import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

function offsetDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function createSqliteRepo() {
  const dataDir = path.resolve(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const db = new DatabaseSync(path.join(dataDir, 'company.db'));
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      department TEXT NOT NULL,
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      monthly_salary REAL NOT NULL DEFAULT 0,
      shift_start TEXT NOT NULL DEFAULT '09:00',
      shift_end TEXT NOT NULL DEFAULT '17:00',
      work_days TEXT NOT NULL DEFAULT 'الأحد - الخميس',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS schedules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      entry_type TEXT NOT NULL DEFAULT 'shift',
      schedule_date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      attendance_status TEXT NOT NULL DEFAULT 'scheduled',
      notes TEXT DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      tx_date TEXT NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'تحويل بنكي',
      status TEXT NOT NULL DEFAULT 'completed',
      notes TEXT DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT NOT NULL,
      client_or_vendor TEXT NOT NULL,
      direction TEXT NOT NULL CHECK(direction IN ('receivable', 'payable')),
      amount REAL NOT NULL,
      due_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      channel TEXT NOT NULL,
      owner_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
      budget REAL NOT NULL DEFAULT 0,
      spent REAL NOT NULL DEFAULT 0,
      leads_count INTEGER NOT NULL DEFAULT 0,
      conversions INTEGER NOT NULL DEFAULT 0,
      revenue_generated REAL NOT NULL DEFAULT 0,
      start_date TEXT NOT NULL,
      end_date TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active'
    );
    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      company TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      source TEXT NOT NULL,
      campaign_id INTEGER REFERENCES campaigns(id) ON DELETE SET NULL,
      assigned_to INTEGER REFERENCES employees(id) ON DELETE SET NULL,
      estimated_value REAL NOT NULL DEFAULT 0,
      stage TEXT NOT NULL DEFAULT 'new',
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS content_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      platform TEXT NOT NULL,
      publish_date TEXT NOT NULL,
      owner_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'idea'
    );
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      client_name TEXT DEFAULT '',
      lead_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
      deadline TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active'
    );
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
      assignee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
      department TEXT NOT NULL DEFAULT 'التشغيل',
      priority TEXT NOT NULL DEFAULT 'medium',
      status TEXT NOT NULL DEFAULT 'todo',
      due_date TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const empCount = db.prepare('SELECT COUNT(*) AS count FROM employees').get().count;
  if (empCount === 0) {
    const insertEmp = db.prepare(`
      INSERT INTO employees (name, role, department, phone, email, monthly_salary, shift_start, shift_end, work_days, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const emp1 = insertEmp.run('أحمد محمود', 'مدير العمليات والشغل', 'الإدارة والتشغيل', '01012345678', 'ahmed@company.com', 18000, '09:00', '17:00', 'الأحد - الخميس', 'active').lastInsertRowid;
    const emp2 = insertEmp.run('سارة خالد', 'مسؤولة التسويق الرقمي', 'التسويق', '01098765432', 'sara@company.com', 12500, '10:00', '18:00', 'الأحد - الخميس', 'active').lastInsertRowid;
    const emp3 = insertEmp.run('كريم عادل', 'محاسب مالي', 'الحسابات', '01122334455', 'karim@company.com', 13000, '09:00', '17:00', 'الأحد - الخميس', 'active').lastInsertRowid;
    const emp4 = insertEmp.run('ندى حسن', 'منفذة مشاريع ومحتوى', 'التشغيل', '01234567890', 'nada@company.com', 9500, '10:00', '18:00', 'الأحد - الخميس', 'remote').lastInsertRowid;
    const emp5 = insertEmp.run('يوسف طارق', 'مسؤول مبيعات وعلاقات عملاء', 'المبيعات', '01555667788', 'youssef@company.com', 11000, '09:30', '17:30', 'الأحد - الخميس', 'active').lastInsertRowid;

    const insertSchedule = db.prepare(`INSERT INTO schedules (employee_id, title, entry_type, schedule_date, start_time, end_time, attendance_status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
    insertSchedule.run(emp1, 'شيفت الصباح ومتابعة تسليمات الأسبوع', 'shift', offsetDate(0), '09:00', '17:00', 'present', 'حضور في الموعد');
    insertSchedule.run(emp2, 'مراجعة أداء حملات ميتا + شيفت العمل', 'shift', offsetDate(0), '10:00', '18:00', 'present', 'متابعة الميزانية الإعلانية');
    insertSchedule.run(emp3, 'تقفيل حسابات الأسبوع ومراجعة الفواتير', 'shift', offsetDate(0), '09:00', '17:00', 'late', 'تأخر 15 دقيقة');
    insertSchedule.run(emp4, 'عمل عن بُعد - تصميم بوستات الحملة', 'shift', offsetDate(0), '10:00', '18:00', 'present', 'شغل أونلاين');
    insertSchedule.run(emp5, 'اجتماع عرض سعر مع عميل النخبة', 'meeting', offsetDate(0), '13:00', '14:30', 'scheduled', 'قاعة الاجتماعات');
    insertSchedule.run(emp2, 'إجازة عارضة معتمدة', 'leave', offsetDate(2), '10:00', '18:00', 'approved_leave', 'تغطية مع ندى');
    insertSchedule.run(emp1, 'اجتماع المراجعة الشهرية للإدارة', 'meeting', offsetDate(1), '11:00', '12:30', 'scheduled', 'عرض أرقام الشهر');

    const insertTx = db.prepare(`INSERT INTO transactions (title, type, category, amount, tx_date, payment_method, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
    insertTx.run('دفعة تعاقد مشروع شركة النور', 'income', 'مبيعات وخدمات', 65000, offsetDate(-10), 'تحويل بنكي', 'completed', 'الدفعة الأولى 50%');
    insertTx.run('إيراد باقة إدارة تسويق شهرية - متجر أفق', 'income', 'مبيعات وخدمات', 28000, offsetDate(-5), 'إنستاباي', 'completed', 'اشتراك شهري');
    insertTx.run('تحصيل استشارات تشغيل وتنظيم', 'income', 'مبيعات وخدمات', 19500, offsetDate(-1), 'تحويل بنكي', 'completed', 'عميل جديد');
    insertTx.run('إيجار مقر الشركة + إنترنت ومرافق', 'expense', 'إيجار ومرافق', 14500, offsetDate(-12), 'تحويل بنكي', 'completed', 'الشهر الحالي');
    insertTx.run('تمويل إعلانات ميتا وجوجل', 'expense', 'تسويق وإعلانات', 12000, offsetDate(-4), 'بطاقة ائتمان', 'completed', 'حملة نهاية العام');
    insertTx.run('تجهيزات مكتبية واشتراكات برامج', 'expense', 'تشغيل ومشتريات', 4800, offsetDate(-2), 'كاش', 'completed', 'اشتراكات أدوات العمل');

    const insertInv = db.prepare(`INSERT INTO invoices (invoice_number, client_or_vendor, direction, amount, due_date, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?)`);
    insertInv.run('INV-2026-014', 'شركة النور للتجارة', 'receivable', 35000, offsetDate(5), 'pending', 'الدفعة الثانية عند التسليم');
    insertInv.run('INV-2026-015', 'مجموعة رواد العقارية', 'receivable', 22000, offsetDate(-2), 'overdue', 'تم إرسال تذكير بالتحصيل');
    insertInv.run('INV-2026-016', 'شركة الاستضافة السحابية', 'payable', 3600, offsetDate(3), 'pending', 'تجديد السيرفرات');
    insertInv.run('INV-2026-012', 'متجر أفق الإلكتروني', 'receivable', 28000, offsetDate(-5), 'paid', 'مدفوعة بالكامل');

    const insertCamp = db.prepare(`INSERT INTO campaigns (name, channel, owner_id, budget, spent, leads_count, conversions, revenue_generated, start_date, end_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const camp1 = insertCamp.run('حملة باقات الشركات Q4', 'فيسبوك وإنستجرام', emp2, 15000, 9200, 84, 9, 54000, offsetDate(-15), offsetDate(15), 'active').lastInsertRowid;
    const camp2 = insertCamp.run('حملة البحث - خدمات الإدارة والتشغيل', 'جوجل', emp2, 10000, 4800, 39, 5, 32000, offsetDate(-10), offsetDate(20), 'active').lastInsertRowid;
    insertCamp.run('حملة تواصل B2B مباشر', 'لينكدإن', emp5, 6000, 1500, 18, 2, 19500, offsetDate(-3), offsetDate(25), 'active');

    const insertLead = db.prepare(`INSERT INTO leads (name, company, phone, source, campaign_id, assigned_to, estimated_value, stage, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    insertLead.run('محمد السعيد', 'شركة الماسة للتوريدات', '01066778899', 'فيسبوك وإنستجرام', camp1, emp5, 30000, 'proposal', 'طلب عرض سعر مفصل قبل الخميس');
    insertLead.run('دينا إبراهيم', 'عيادات الشفاء', '01144556677', 'جوجل', camp2, emp5, 18000, 'contacted', 'مهتمة بباقة التسويق والمواعيد');
    insertLead.run('شريف المنياوي', 'مصنع الدلتا', '01299887766', 'فيسبوك وإنستجرام', camp1, emp2, 45000, 'new', 'سجل اليوم عبر نموذج الإعلان');
    insertLead.run('هبة عادل', 'مؤسسة أفق', '01022334411', 'جوجل', camp2, emp5, 28000, 'won', 'تم التعاقد وتحصيل الفاتورة');

    const insertPost = db.prepare(`INSERT INTO content_posts (title, platform, publish_date, owner_id, status) VALUES (?, ?, ?, ?, ?)`);
    insertPost.run('فيديو: 5 أخطاء تضيع شغل شركتك وكيف تنظمها', 'إنستجرام وريلز', offsetDate(0), emp4, 'scheduled');
    insertPost.run('دراسة حالة: زيادة المبيعات 40% بعد تنظيم المواعيد', 'لينكدإن', offsetDate(1), emp2, 'in_production');
    insertPost.run('بوست تعريفي بباقة إدارة الحسابات والتشغيل', 'فيسبوك', offsetDate(3), emp4, 'idea');

    const insertProj = db.prepare(`INSERT INTO projects (name, client_name, lead_id, deadline, status) VALUES (?, ?, ?, ?, ?)`);
    const proj1 = insertProj.run('إعادة هيكلة وتشغيل شركة النور', 'شركة النور للتجارة', emp1, offsetDate(14), 'active').lastInsertRowid;
    const proj2 = insertProj.run('إطلاق الحملة الموسمية لمتجر أفق', 'متجر أفق الإلكتروني', emp2, offsetDate(9), 'active').lastInsertRowid;
    const proj3 = insertProj.run('التقفيل المالي وميزانية الربع', 'داخلي - الشركة', emp3, offsetDate(5), 'active').lastInsertRowid;

    const insertTask = db.prepare(`INSERT INTO tasks (title, description, project_id, assignee_id, department, priority, status, due_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
    insertTask.run('تجهيز جدول شيفتات فريق المبيعات للشهر القادم', 'توزيع ساعات العمل والإجازات بدون تعارض', proj1, emp1, 'الإدارة والتشغيل', 'high', 'in_progress', offsetDate(1));
    insertTask.run('تصميم 6 إعلانات جديدة لحملة باقات الشركات', 'التركيز على العروض المجمعة للشركات', proj2, emp4, 'التسويق', 'urgent', 'todo', offsetDate(0));
    insertTask.run('متابعة تحصيل فاتورة مجموعة رواد المتأخرة', 'الاتصال بالمدير المالي وإرسال نسخة الفاتورة', proj3, emp3, 'الحسابات', 'urgent', 'in_progress', offsetDate(0));
    insertTask.run('إرسال عرض السعر لشركة الماسة للتوريدات', 'يشمل خطة التنفيذ والجدول الزمني', proj1, emp5, 'المبيعات', 'high', 'review', offsetDate(1));
    insertTask.run('مراجعة تكلفة العميل المحتمل CPL في حملات جوجل', 'تحسين الكلمات المفتاحية لتقليل الهدر', proj2, emp2, 'التسويق', 'medium', 'done', offsetDate(-1));
    insertTask.run('إعداد مسير الرواتب والمكافآت الشهري', 'مراجعة الحضور والانصراف والتأخيرات قبل الصرف', proj3, emp3, 'الحسابات', 'high', 'todo', offsetDate(4));
  }

  return {
    provider: 'sqlite',
    async getDashboard() {
      const today = new Date().toISOString().slice(0, 10);
      const employees = db.prepare(`
        SELECT COUNT(*) AS totalEmployees,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS activeCount,
          SUM(CASE WHEN status = 'remote' THEN 1 ELSE 0 END) AS remoteCount,
          SUM(CASE WHEN status = 'on_leave' THEN 1 ELSE 0 END) AS onLeaveCount,
          COALESCE(SUM(monthly_salary), 0) AS totalPayroll
        FROM employees
      `).get();
      const todaySchedules = db.prepare(`
        SELECT s.*, e.name AS employee_name, e.role AS employee_role, e.department
        FROM schedules s JOIN employees e ON e.id = s.employee_id
        WHERE s.schedule_date = ? ORDER BY s.start_time ASC
      `).all(today);
      const financeStats = db.prepare(`
        SELECT COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS totalIncome,
          COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS totalExpense
        FROM transactions
      `).get();
      const invoiceStats = db.prepare(`
        SELECT COALESCE(SUM(CASE WHEN direction = 'receivable' AND status != 'paid' THEN amount ELSE 0 END), 0) AS pendingReceivables,
          COALESCE(SUM(CASE WHEN direction = 'payable' AND status != 'paid' THEN amount ELSE 0 END), 0) AS pendingPayables,
          SUM(CASE WHEN status = 'overdue' THEN 1 ELSE 0 END) AS overdueCount
        FROM invoices
      `).get();
      const marketingStats = db.prepare(`
        SELECT COUNT(*) AS totalCampaigns,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS activeCampaigns,
          COALESCE(SUM(budget), 0) AS totalBudget,
          COALESCE(SUM(spent), 0) AS totalSpent,
          COALESCE(SUM(leads_count), 0) AS totalLeads,
          COALESCE(SUM(revenue_generated), 0) AS totalCampaignRevenue
        FROM campaigns
      `).get();
      const leadStages = db.prepare(`SELECT stage, COUNT(*) AS count, COALESCE(SUM(estimated_value), 0) AS value FROM leads GROUP BY stage`).all();
      const taskStats = db.prepare(`
        SELECT COUNT(*) AS totalTasks,
          SUM(CASE WHEN status = 'todo' THEN 1 ELSE 0 END) AS todoCount,
          SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS inProgressCount,
          SUM(CASE WHEN status = 'review' THEN 1 ELSE 0 END) AS reviewCount,
          SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS doneCount,
          SUM(CASE WHEN priority = 'urgent' AND status != 'done' THEN 1 ELSE 0 END) AS urgentOpenCount
        FROM tasks
      `).get();
      const urgentTasks = db.prepare(`
        SELECT t.*, e.name AS assignee_name, p.name AS project_name
        FROM tasks t LEFT JOIN employees e ON e.id = t.assignee_id LEFT JOIN projects p ON p.id = t.project_id
        WHERE t.status != 'done'
        ORDER BY CASE t.priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END, t.due_date ASC
        LIMIT 6
      `).all();
      const recentTransactions = db.prepare(`SELECT * FROM transactions ORDER BY tx_date DESC, id DESC LIMIT 5`).all();

      return {
        today,
        employees,
        todaySchedules,
        finance: { ...financeStats, netProfit: financeStats.totalIncome - financeStats.totalExpense, ...invoiceStats },
        marketing: { ...marketingStats, leadStages },
        tasks: { ...taskStats, urgentTasks },
        recentTransactions,
      };
    },
    async listEmployees() {
      return db.prepare('SELECT * FROM employees ORDER BY id DESC').all();
    },
    async createEmployee(body) {
      const info = db.prepare(`
        INSERT INTO employees (name, role, department, phone, email, monthly_salary, shift_start, shift_end, work_days, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(body.name, body.role, body.department, body.phone ?? '', body.email ?? '', Number(body.monthly_salary) || 0, body.shift_start ?? '09:00', body.shift_end ?? '17:00', body.work_days ?? 'الأحد - الخميس', body.status ?? 'active');
      return db.prepare('SELECT * FROM employees WHERE id = ?').get(info.lastInsertRowid);
    },
    async updateEmployee(id, body) {
      const existing = db.prepare('SELECT * FROM employees WHERE id = ?').get(id);
      if (!existing) return null;
      const updated = { ...existing };
      for (const f of ['name', 'role', 'department', 'phone', 'email', 'monthly_salary', 'shift_start', 'shift_end', 'work_days', 'status']) {
        if (body[f] !== undefined) updated[f] = f === 'monthly_salary' ? Number(body[f]) || 0 : body[f];
      }
      db.prepare(`UPDATE employees SET name=?, role=?, department=?, phone=?, email=?, monthly_salary=?, shift_start=?, shift_end=?, work_days=?, status=? WHERE id=?`)
        .run(updated.name, updated.role, updated.department, updated.phone, updated.email, updated.monthly_salary, updated.shift_start, updated.shift_end, updated.work_days, updated.status, id);
      return db.prepare('SELECT * FROM employees WHERE id = ?').get(id);
    },
    async deleteEmployee(id) {
      return db.prepare('DELETE FROM employees WHERE id = ?').run(id).changes > 0;
    },
    async listSchedules(date) {
      const sql = `SELECT s.*, e.name AS employee_name, e.role AS employee_role, e.department FROM schedules s JOIN employees e ON e.id = s.employee_id ${date ? 'WHERE s.schedule_date = ?' : ''} ORDER BY s.schedule_date ASC, s.start_time ASC`;
      return date ? db.prepare(sql).all(date) : db.prepare(sql).all();
    },
    async createSchedule(body) {
      const info = db.prepare(`INSERT INTO schedules (employee_id, title, entry_type, schedule_date, start_time, end_time, attendance_status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(Number(body.employee_id), body.title, body.entry_type ?? 'shift', body.schedule_date, body.start_time, body.end_time, body.attendance_status ?? 'scheduled', body.notes ?? '');
      return db.prepare(`SELECT s.*, e.name AS employee_name, e.role AS employee_role, e.department FROM schedules s JOIN employees e ON e.id = s.employee_id WHERE s.id = ?`).get(info.lastInsertRowid);
    },
    async updateSchedule(id, body) {
      const existing = db.prepare('SELECT * FROM schedules WHERE id = ?').get(id);
      if (!existing) return null;
      const updated = { ...existing };
      for (const f of ['employee_id', 'title', 'entry_type', 'schedule_date', 'start_time', 'end_time', 'attendance_status', 'notes']) {
        if (body[f] !== undefined) updated[f] = f === 'employee_id' ? Number(body[f]) : body[f];
      }
      db.prepare(`UPDATE schedules SET employee_id=?, title=?, entry_type=?, schedule_date=?, start_time=?, end_time=?, attendance_status=?, notes=? WHERE id=?`)
        .run(updated.employee_id, updated.title, updated.entry_type, updated.schedule_date, updated.start_time, updated.end_time, updated.attendance_status, updated.notes, id);
      return db.prepare(`SELECT s.*, e.name AS employee_name, e.role AS employee_role, e.department FROM schedules s JOIN employees e ON e.id = s.employee_id WHERE s.id = ?`).get(id);
    },
    async deleteSchedule(id) {
      return db.prepare('DELETE FROM schedules WHERE id = ?').run(id).changes > 0;
    },
    async getFinanceOverview() {
      const transactions = db.prepare('SELECT * FROM transactions ORDER BY tx_date DESC, id DESC').all();
      const invoices = db.prepare('SELECT * FROM invoices ORDER BY due_date ASC, id DESC').all();
      const payrollEmployees = db.prepare('SELECT id, name, role, department, monthly_salary, status FROM employees ORDER BY monthly_salary DESC').all();
      const summary = db.prepare(`SELECT COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS totalIncome, COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS totalExpense FROM transactions`).get();
      const totalPayroll = payrollEmployees.reduce((acc, e) => acc + (Number(e.monthly_salary) || 0), 0);
      return { summary: { totalIncome: summary.totalIncome, totalExpense: summary.totalExpense, netProfit: summary.totalIncome - summary.totalExpense, totalPayroll }, transactions, invoices, payrollEmployees };
    },
    async createTransaction(body) {
      const info = db.prepare(`INSERT INTO transactions (title, type, category, amount, tx_date, payment_method, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(body.title, body.type, body.category, Number(body.amount), body.tx_date, body.payment_method ?? 'تحويل بنكي', body.status ?? 'completed', body.notes ?? '');
      return db.prepare('SELECT * FROM transactions WHERE id = ?').get(info.lastInsertRowid);
    },
    async deleteTransaction(id) {
      return db.prepare('DELETE FROM transactions WHERE id = ?').run(id).changes > 0;
    },
    async createInvoice(body) {
      const info = db.prepare(`INSERT INTO invoices (invoice_number, client_or_vendor, direction, amount, due_date, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .run(body.invoice_number, body.client_or_vendor, body.direction, Number(body.amount), body.due_date, body.status ?? 'pending', body.notes ?? '');
      return db.prepare('SELECT * FROM invoices WHERE id = ?').get(info.lastInsertRowid);
    },
    async updateInvoiceStatus(id, status, recordTransaction) {
      const existing = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
      if (!existing) return null;
      const nextStatus = status ?? existing.status;
      db.prepare('UPDATE invoices SET status = ? WHERE id = ?').run(nextStatus, id);
      if (recordTransaction && nextStatus === 'paid' && existing.status !== 'paid') {
        const today = new Date().toISOString().slice(0, 10);
        const txType = existing.direction === 'receivable' ? 'income' : 'expense';
        const txCategory = existing.direction === 'receivable' ? 'مبيعات وخدمات' : 'تشغيل ومشتريات';
        db.prepare(`INSERT INTO transactions (title, type, category, amount, tx_date, payment_method, status, notes) VALUES (?, ?, ?, ?, ?, 'تحويل بنكي', 'completed', 'تم التسجيل تلقائياً من الفواتير')`)
          .run(`سداد فاتورة ${existing.invoice_number} - ${existing.client_or_vendor}`, txType, txCategory, existing.amount, today);
      }
      return db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
    },
    async deleteInvoice(id) {
      return db.prepare('DELETE FROM invoices WHERE id = ?').run(id).changes > 0;
    },
    async getMarketingOverview() {
      const campaigns = db.prepare(`SELECT c.*, e.name AS owner_name FROM campaigns c LEFT JOIN employees e ON e.id = c.owner_id ORDER BY c.id DESC`).all();
      const leads = db.prepare(`SELECT l.*, c.name AS campaign_name, e.name AS assignee_name FROM leads l LEFT JOIN campaigns c ON c.id = l.campaign_id LEFT JOIN employees e ON e.id = l.assigned_to ORDER BY l.id DESC`).all();
      const contentPosts = db.prepare(`SELECT p.*, e.name AS owner_name FROM content_posts p LEFT JOIN employees e ON e.id = p.owner_id ORDER BY p.publish_date ASC, p.id DESC`).all();
      return { campaigns, leads, contentPosts };
    },
    async createCampaign(body) {
      const info = db.prepare(`INSERT INTO campaigns (name, channel, owner_id, budget, spent, leads_count, conversions, revenue_generated, start_date, end_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(body.name, body.channel, body.owner_id ? Number(body.owner_id) : null, Number(body.budget) || 0, Number(body.spent) || 0, Number(body.leads_count) || 0, Number(body.conversions) || 0, Number(body.revenue_generated) || 0, body.start_date, body.end_date ?? '', body.status ?? 'active');
      return db.prepare(`SELECT c.*, e.name AS owner_name FROM campaigns c LEFT JOIN employees e ON e.id = c.owner_id WHERE c.id = ?`).get(info.lastInsertRowid);
    },
    async updateCampaign(id, body) {
      const existing = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(id);
      if (!existing) return null;
      const numFields = new Set(['budget', 'spent', 'leads_count', 'conversions', 'revenue_generated']);
      const updated = { ...existing };
      for (const k of ['name', 'channel', 'owner_id', 'budget', 'spent', 'leads_count', 'conversions', 'revenue_generated', 'start_date', 'end_date', 'status']) {
        if (body[k] !== undefined) {
          if (k === 'owner_id') updated[k] = body[k] ? Number(body[k]) : null;
          else if (numFields.has(k)) updated[k] = Number(body[k]) || 0;
          else updated[k] = body[k];
        }
      }
      db.prepare(`UPDATE campaigns SET name=?, channel=?, owner_id=?, budget=?, spent=?, leads_count=?, conversions=?, revenue_generated=?, start_date=?, end_date=?, status=? WHERE id=?`)
        .run(updated.name, updated.channel, updated.owner_id, updated.budget, updated.spent, updated.leads_count, updated.conversions, updated.revenue_generated, updated.start_date, updated.end_date, updated.status, id);
      return db.prepare(`SELECT c.*, e.name AS owner_name FROM campaigns c LEFT JOIN employees e ON e.id = c.owner_id WHERE c.id = ?`).get(id);
    },
    async deleteCampaign(id) {
      return db.prepare('DELETE FROM campaigns WHERE id = ?').run(id).changes > 0;
    },
    async createLead(body) {
      const info = db.prepare(`INSERT INTO leads (name, company, phone, source, campaign_id, assigned_to, estimated_value, stage, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(body.name, body.company ?? '', body.phone ?? '', body.source, body.campaign_id ? Number(body.campaign_id) : null, body.assigned_to ? Number(body.assigned_to) : null, Number(body.estimated_value) || 0, body.stage ?? 'new', body.notes ?? '');
      return db.prepare(`SELECT l.*, c.name AS campaign_name, e.name AS assignee_name FROM leads l LEFT JOIN campaigns c ON c.id = l.campaign_id LEFT JOIN employees e ON e.id = l.assigned_to WHERE l.id = ?`).get(info.lastInsertRowid);
    },
    async updateLead(id, body) {
      const existing = db.prepare('SELECT * FROM leads WHERE id = ?').get(id);
      if (!existing) return null;
      db.prepare('UPDATE leads SET stage = ?, notes = ?, estimated_value = ? WHERE id = ?').run(
        body.stage ?? existing.stage,
        body.notes ?? existing.notes,
        body.estimated_value !== undefined ? Number(body.estimated_value) : existing.estimated_value,
        id
      );
      return db.prepare(`SELECT l.*, c.name AS campaign_name, e.name AS assignee_name FROM leads l LEFT JOIN campaigns c ON c.id = l.campaign_id LEFT JOIN employees e ON e.id = l.assigned_to WHERE l.id = ?`).get(id);
    },
    async deleteLead(id) {
      return db.prepare('DELETE FROM leads WHERE id = ?').run(id).changes > 0;
    },
    async createContentPost(body) {
      const info = db.prepare(`INSERT INTO content_posts (title, platform, publish_date, owner_id, status) VALUES (?, ?, ?, ?, ?)`)
        .run(body.title, body.platform, body.publish_date, body.owner_id ? Number(body.owner_id) : null, body.status ?? 'idea');
      return db.prepare(`SELECT p.*, e.name AS owner_name FROM content_posts p LEFT JOIN employees e ON e.id = p.owner_id WHERE p.id = ?`).get(info.lastInsertRowid);
    },
    async updateContentPost(id, body) {
      const existing = db.prepare('SELECT * FROM content_posts WHERE id = ?').get(id);
      if (!existing) return null;
      db.prepare('UPDATE content_posts SET status = ? WHERE id = ?').run(body.status ?? existing.status, id);
      return db.prepare(`SELECT p.*, e.name AS owner_name FROM content_posts p LEFT JOIN employees e ON e.id = p.owner_id WHERE p.id = ?`).get(id);
    },
    async deleteContentPost(id) {
      return db.prepare('DELETE FROM content_posts WHERE id = ?').run(id).changes > 0;
    },
    async getTasksOverview() {
      const projects = db.prepare(`
        SELECT p.*, e.name AS lead_name,
          (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) AS total_tasks,
          (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'done') AS done_tasks
        FROM projects p LEFT JOIN employees e ON e.id = p.lead_id ORDER BY p.id DESC
      `).all();
      const tasks = db.prepare(`
        SELECT t.*, e.name AS assignee_name, p.name AS project_name
        FROM tasks t LEFT JOIN employees e ON e.id = t.assignee_id LEFT JOIN projects p ON p.id = t.project_id
        ORDER BY CASE t.priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END, t.id DESC
      `).all();
      return { projects, tasks };
    },
    async createProject(body) {
      const info = db.prepare(`INSERT INTO projects (name, client_name, lead_id, deadline, status) VALUES (?, ?, ?, ?, ?)`)
        .run(body.name, body.client_name ?? '', body.lead_id ? Number(body.lead_id) : null, body.deadline ?? '', body.status ?? 'active');
      return db.prepare(`SELECT p.*, e.name AS lead_name, 0 AS total_tasks, 0 AS done_tasks FROM projects p LEFT JOIN employees e ON e.id = p.lead_id WHERE p.id = ?`).get(info.lastInsertRowid);
    },
    async deleteProject(id) {
      return db.prepare('DELETE FROM projects WHERE id = ?').run(id).changes > 0;
    },
    async createTask(body) {
      const info = db.prepare(`INSERT INTO tasks (title, description, project_id, assignee_id, department, priority, status, due_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(body.title, body.description ?? '', body.project_id ? Number(body.project_id) : null, body.assignee_id ? Number(body.assignee_id) : null, body.department ?? 'التشغيل', body.priority ?? 'medium', body.status ?? 'todo', body.due_date ?? '');
      return db.prepare(`SELECT t.*, e.name AS assignee_name, p.name AS project_name FROM tasks t LEFT JOIN employees e ON e.id = t.assignee_id LEFT JOIN projects p ON p.id = t.project_id WHERE t.id = ?`).get(info.lastInsertRowid);
    },
    async updateTask(id, body) {
      const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
      if (!existing) return null;
      const updated = { ...existing };
      for (const f of ['title', 'description', 'project_id', 'assignee_id', 'department', 'priority', 'status', 'due_date']) {
        if (body[f] !== undefined) updated[f] = (f === 'project_id' || f === 'assignee_id') ? (body[f] ? Number(body[f]) : null) : body[f];
      }
      db.prepare(`UPDATE tasks SET title=?, description=?, project_id=?, assignee_id=?, department=?, priority=?, status=?, due_date=? WHERE id=?`)
        .run(updated.title, updated.description, updated.project_id, updated.assignee_id, updated.department, updated.priority, updated.status, updated.due_date, id);
      return db.prepare(`SELECT t.*, e.name AS assignee_name, p.name AS project_name FROM tasks t LEFT JOIN employees e ON e.id = t.assignee_id LEFT JOIN projects p ON p.id = t.project_id WHERE t.id = ?`).get(id);
    },
    async deleteTask(id) {
      return db.prepare('DELETE FROM tasks WHERE id = ?').run(id).changes > 0;
    },
  };
}
