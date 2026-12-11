-- ============================================================================
-- Company Ops Hub - Supabase PostgreSQL Schema & Seed Script
-- انسخ هذا الملف بالكامل وشغّله داخل Supabase -> SQL Editor
-- ============================================================================

-- 1. جدول الموظفين
CREATE TABLE IF NOT EXISTS employees (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  department TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  monthly_salary DOUBLE PRECISION NOT NULL DEFAULT 0,
  shift_start TEXT NOT NULL DEFAULT '09:00',
  shift_end TEXT NOT NULL DEFAULT '17:00',
  work_days TEXT NOT NULL DEFAULT 'الأحد - الخميس',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'remote', 'on_leave')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. جدول مواعيد الموظفين والشيفتات والحضور
CREATE TABLE IF NOT EXISTS schedules (
  id BIGSERIAL PRIMARY KEY,
  employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  entry_type TEXT NOT NULL DEFAULT 'shift' CHECK (entry_type IN ('shift', 'meeting', 'leave', 'overtime')),
  schedule_date DATE NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  attendance_status TEXT NOT NULL DEFAULT 'scheduled' CHECK (attendance_status IN ('scheduled', 'present', 'late', 'absent', 'approved_leave')),
  notes TEXT NOT NULL DEFAULT ''
);

-- 3. جدول الحركات المالية (إيرادات ومصروفات)
CREATE TABLE IF NOT EXISTS transactions (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT NOT NULL,
  amount DOUBLE PRECISION NOT NULL,
  tx_date DATE NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'تحويل بنكي',
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'pending')),
  notes TEXT NOT NULL DEFAULT ''
);

-- 4. جدول الفواتير والتحصيل
CREATE TABLE IF NOT EXISTS invoices (
  id BIGSERIAL PRIMARY KEY,
  invoice_number TEXT NOT NULL,
  client_or_vendor TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('receivable', 'payable')),
  amount DOUBLE PRECISION NOT NULL,
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('paid', 'pending', 'overdue')),
  notes TEXT NOT NULL DEFAULT ''
);

-- 5. جدول الحملات التسويقية
CREATE TABLE IF NOT EXISTS campaigns (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  channel TEXT NOT NULL,
  owner_id BIGINT REFERENCES employees(id) ON DELETE SET NULL,
  budget DOUBLE PRECISION NOT NULL DEFAULT 0,
  spent DOUBLE PRECISION NOT NULL DEFAULT 0,
  leads_count INTEGER NOT NULL DEFAULT 0,
  conversions INTEGER NOT NULL DEFAULT 0,
  revenue_generated DOUBLE PRECISION NOT NULL DEFAULT 0,
  start_date DATE NOT NULL,
  end_date TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('planned', 'active', 'paused', 'completed'))
);

-- 6. جدول العملاء المحتملين (Leads)
CREATE TABLE IF NOT EXISTS leads (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL,
  campaign_id BIGINT REFERENCES campaigns(id) ON DELETE SET NULL,
  assigned_to BIGINT REFERENCES employees(id) ON DELETE SET NULL,
  estimated_value DOUBLE PRECISION NOT NULL DEFAULT 0,
  stage TEXT NOT NULL DEFAULT 'new' CHECK (stage IN ('new', 'contacted', 'proposal', 'won', 'lost')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. جدول خطة المحتوى التسويقي
CREATE TABLE IF NOT EXISTS content_posts (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  platform TEXT NOT NULL,
  publish_date DATE NOT NULL,
  owner_id BIGINT REFERENCES employees(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'idea' CHECK (status IN ('idea', 'in_production', 'scheduled', 'published'))
);

-- 8. جدول المشاريع
CREATE TABLE IF NOT EXISTS projects (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  client_name TEXT NOT NULL DEFAULT '',
  lead_id BIGINT REFERENCES employees(id) ON DELETE SET NULL,
  deadline TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('planning', 'active', 'on_hold', 'completed'))
);

-- 9. جدول مهام الشغل
CREATE TABLE IF NOT EXISTS tasks (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  project_id BIGINT REFERENCES projects(id) ON DELETE SET NULL,
  assignee_id BIGINT REFERENCES employees(id) ON DELETE SET NULL,
  department TEXT NOT NULL DEFAULT 'التشغيل',
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'review', 'done')),
  due_date TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- فهارس لتحسين سرعة الاستعلامات
CREATE INDEX IF NOT EXISTS idx_schedules_date ON schedules(schedule_date);
CREATE INDEX IF NOT EXISTS idx_schedules_employee ON schedules(employee_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(tx_date DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_due_date ON invoices(due_date);
CREATE INDEX IF NOT EXISTS idx_leads_stage ON leads(stage);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);

-- تفعيل حماية RLS (الـ Backend على Vercel يستخدم service_role key فيتجاوز القيود بأمان)
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- بيانات مبدئية واقعية (تُضاف مرة واحدة فقط إذا كانت الجداول فارغة)
-- ============================================================================
DO $$
DECLARE
  emp1 BIGINT;
  emp2 BIGINT;
  emp3 BIGINT;
  emp4 BIGINT;
  emp5 BIGINT;
  camp1 BIGINT;
  camp2 BIGINT;
  proj1 BIGINT;
  proj2 BIGINT;
  proj3 BIGINT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM employees LIMIT 1) THEN
    INSERT INTO employees (name, role, department, phone, email, monthly_salary, shift_start, shift_end, work_days, status)
    VALUES ('أحمد محمود', 'مدير العمليات والشغل', 'الإدارة والتشغيل', '01012345678', 'ahmed@company.com', 18000, '09:00', '17:00', 'الأحد - الخميس', 'active')
    RETURNING id INTO emp1;

    INSERT INTO employees (name, role, department, phone, email, monthly_salary, shift_start, shift_end, work_days, status)
    VALUES ('سارة خالد', 'مسؤولة التسويق الرقمي', 'التسويق', '01098765432', 'sara@company.com', 12500, '10:00', '18:00', 'الأحد - الخميس', 'active')
    RETURNING id INTO emp2;

    INSERT INTO employees (name, role, department, phone, email, monthly_salary, shift_start, shift_end, work_days, status)
    VALUES ('كريم عادل', 'محاسب مالي', 'الحسابات', '01122334455', 'karim@company.com', 13000, '09:00', '17:00', 'الأحد - الخميس', 'active')
    RETURNING id INTO emp3;

    INSERT INTO employees (name, role, department, phone, email, monthly_salary, shift_start, shift_end, work_days, status)
    VALUES ('ندى حسن', 'منفذة مشاريع ومحتوى', 'التشغيل', '01234567890', 'nada@company.com', 9500, '10:00', '18:00', 'الأحد - الخميس', 'remote')
    RETURNING id INTO emp4;

    INSERT INTO employees (name, role, department, phone, email, monthly_salary, shift_start, shift_end, work_days, status)
    VALUES ('يوسف طارق', 'مسؤول مبيعات وعلاقات عملاء', 'المبيعات', '01555667788', 'youssef@company.com', 11000, '09:30', '17:30', 'الأحد - الخميس', 'active')
    RETURNING id INTO emp5;

    INSERT INTO schedules (employee_id, title, entry_type, schedule_date, start_time, end_time, attendance_status, notes) VALUES
      (emp1, 'شيفت الصباح ومتابعة تسليمات الأسبوع', 'shift', CURRENT_DATE, '09:00', '17:00', 'present', 'حضور في الموعد'),
      (emp2, 'مراجعة أداء حملات ميتا + شيفت العمل', 'shift', CURRENT_DATE, '10:00', '18:00', 'present', 'متابعة الميزانية الإعلانية'),
      (emp3, 'تقفيل حسابات الأسبوع ومراجعة الفواتير', 'shift', CURRENT_DATE, '09:00', '17:00', 'late', 'تأخر 15 دقيقة'),
      (emp4, 'عمل عن بُعد - تصميم بوستات الحملة', 'shift', CURRENT_DATE, '10:00', '18:00', 'present', 'شغل أونلاين'),
      (emp5, 'اجتماع عرض سعر مع عميل النخبة', 'meeting', CURRENT_DATE, '13:00', '14:30', 'scheduled', 'قاعة الاجتماعات'),
      (emp2, 'إجازة عارضة معتمدة', 'leave', CURRENT_DATE + 2, '10:00', '18:00', 'approved_leave', 'تغطية مع ندى'),
      (emp1, 'اجتماع المراجعة الشهرية للإدارة', 'meeting', CURRENT_DATE + 1, '11:00', '12:30', 'scheduled', 'عرض أرقام الشهر');

    INSERT INTO transactions (title, type, category, amount, tx_date, payment_method, status, notes) VALUES
      ('دفعة تعاقد مشروع شركة النور', 'income', 'مبيعات وخدمات', 65000, CURRENT_DATE - 10, 'تحويل بنكي', 'completed', 'الدفعة الأولى 50%'),
      ('إيراد باقة إدارة تسويق شهرية - متجر أفق', 'income', 'مبيعات وخدمات', 28000, CURRENT_DATE - 5, 'إنستاباي', 'completed', 'اشتراك شهري'),
      ('تحصيل استشارات تشغيل وتنظيم', 'income', 'مبيعات وخدمات', 19500, CURRENT_DATE - 1, 'تحويل بنكي', 'completed', 'عميل جديد'),
      ('إيجار مقر الشركة + إنترنت ومرافق', 'expense', 'إيجار ومرافق', 14500, CURRENT_DATE - 12, 'تحويل بنكي', 'completed', 'الشهر الحالي'),
      ('تمويل إعلانات ميتا وجوجل', 'expense', 'تسويق وإعلانات', 12000, CURRENT_DATE - 4, 'بطاقة ائتمان', 'completed', 'حملة نهاية العام'),
      ('تجهيزات مكتبية واشتراكات برامج', 'expense', 'تشغيل ومشتريات', 4800, CURRENT_DATE - 2, 'كاش', 'completed', 'اشتراكات أدوات العمل');

    INSERT INTO invoices (invoice_number, client_or_vendor, direction, amount, due_date, status, notes) VALUES
      ('INV-2026-014', 'شركة النور للتجارة', 'receivable', 35000, CURRENT_DATE + 5, 'pending', 'الدفعة الثانية عند التسليم'),
      ('INV-2026-015', 'مجموعة رواد العقارية', 'receivable', 22000, CURRENT_DATE - 2, 'overdue', 'تم إرسال تذكير بالتحصيل'),
      ('INV-2026-016', 'شركة الاستضافة السحابية', 'payable', 3600, CURRENT_DATE + 3, 'pending', 'تجديد السيرفرات'),
      ('INV-2026-012', 'متجر أفق الإلكتروني', 'receivable', 28000, CURRENT_DATE - 5, 'paid', 'مدفوعة بالكامل');

    INSERT INTO campaigns (name, channel, owner_id, budget, spent, leads_count, conversions, revenue_generated, start_date, end_date, status)
    VALUES ('حملة باقات الشركات Q4', 'فيسبوك وإنستجرام', emp2, 15000, 9200, 84, 9, 54000, CURRENT_DATE - 15, (CURRENT_DATE + 15)::TEXT, 'active')
    RETURNING id INTO camp1;

    INSERT INTO campaigns (name, channel, owner_id, budget, spent, leads_count, conversions, revenue_generated, start_date, end_date, status)
    VALUES ('حملة البحث - خدمات الإدارة والتشغيل', 'جوجل', emp2, 10000, 4800, 39, 5, 32000, CURRENT_DATE - 10, (CURRENT_DATE + 20)::TEXT, 'active')
    RETURNING id INTO camp2;

    INSERT INTO campaigns (name, channel, owner_id, budget, spent, leads_count, conversions, revenue_generated, start_date, end_date, status)
    VALUES ('حملة تواصل B2B مباشر', 'لينكدإن', emp5, 6000, 1500, 18, 2, 19500, CURRENT_DATE - 3, (CURRENT_DATE + 25)::TEXT, 'active');

    INSERT INTO leads (name, company, phone, source, campaign_id, assigned_to, estimated_value, stage, notes) VALUES
      ('محمد السعيد', 'شركة الماسة للتوريدات', '01066778899', 'فيسبوك وإنستجرام', camp1, emp5, 30000, 'proposal', 'طلب عرض سعر مفصل قبل الخميس'),
      ('دينا إبراهيم', 'عيادات الشفاء', '01144556677', 'جوجل', camp2, emp5, 18000, 'contacted', 'مهتمة بباقة التسويق والمواعيد'),
      ('شريف المنياوي', 'مصنع الدلتا', '01299887766', 'فيسبوك وإنستجرام', camp1, emp2, 45000, 'new', 'سجل اليوم عبر نموذج الإعلان'),
      ('هبة عادل', 'مؤسسة أفق', '01022334411', 'جوجل', camp2, emp5, 28000, 'won', 'تم التعاقد وتحصيل الفاتورة');

    INSERT INTO content_posts (title, platform, publish_date, owner_id, status) VALUES
      ('فيديو: 5 أخطاء تضيع شغل شركتك وكيف تنظمها', 'إنستجرام وريلز', CURRENT_DATE, emp4, 'scheduled'),
      ('دراسة حالة: زيادة المبيعات 40% بعد تنظيم المواعيد', 'لينكدإن', CURRENT_DATE + 1, emp2, 'in_production'),
      ('بوست تعريفي بباقة إدارة الحسابات والتشغيل', 'فيسبوك', CURRENT_DATE + 3, emp4, 'idea');

    INSERT INTO projects (name, client_name, lead_id, deadline, status)
    VALUES ('إعادة هيكلة وتشغيل شركة النور', 'شركة النور للتجارة', emp1, (CURRENT_DATE + 14)::TEXT, 'active')
    RETURNING id INTO proj1;

    INSERT INTO projects (name, client_name, lead_id, deadline, status)
    VALUES ('إطلاق الحملة الموسمية لمتجر أفق', 'متجر أفق الإلكتروني', emp2, (CURRENT_DATE + 9)::TEXT, 'active')
    RETURNING id INTO proj2;

    INSERT INTO projects (name, client_name, lead_id, deadline, status)
    VALUES ('التقفيل المالي وميزانية الربع', 'داخلي - الشركة', emp3, (CURRENT_DATE + 5)::TEXT, 'active')
    RETURNING id INTO proj3;

    INSERT INTO tasks (title, description, project_id, assignee_id, department, priority, status, due_date) VALUES
      ('تجهيز جدول شيفتات فريق المبيعات للشهر القادم', 'توزيع ساعات العمل والإجازات بدون تعارض', proj1, emp1, 'الإدارة والتشغيل', 'high', 'in_progress', (CURRENT_DATE + 1)::TEXT),
      ('تصميم 6 إعلانات جديدة لحملة باقات الشركات', 'التركيز على العروض المجمعة للشركات', proj2, emp4, 'التسويق', 'urgent', 'todo', CURRENT_DATE::TEXT),
      ('متابعة تحصيل فاتورة مجموعة رواد المتأخرة', 'الاتصال بالمدير المالي وإرسال نسخة الفاتورة', proj3, emp3, 'الحسابات', 'urgent', 'in_progress', CURRENT_DATE::TEXT),
      ('إرسال عرض السعر لشركة الماسة للتوريدات', 'يشمل خطة التنفيذ والجدول الزمني', proj1, emp5, 'المبيعات', 'high', 'review', (CURRENT_DATE + 1)::TEXT),
      ('مراجعة تكلفة العميل المحتمل CPL في حملات جوجل', 'تحسين الكلمات المفتاحية لتقليل الهدر', proj2, emp2, 'التسويق', 'medium', 'done', (CURRENT_DATE - 1)::TEXT),
      ('إعداد مسير الرواتب والمكافآت الشهري', 'مراجعة الحضور والانصراف والتأخيرات قبل الصرف', proj3, emp3, 'الحسابات', 'high', 'todo', (CURRENT_DATE + 4)::TEXT);
  END IF;
END $$;
