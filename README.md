# نظام إدارة الشركة (Company Ops Hub)

نظام متكامل ومنظم باللغة العربية (RTL) لإدارة تشغيل الشركة اليومي وربط الأقسام ببعضها، يدعم العمل **محلياً عبر SQLite** أو **سحابياً عبر Supabase + Vercel**.

## الأقسام الرئيسية
1. **لوحة التحكم (`src/pages/DashboardPage.tsx`)**: ملخص حي لمواعيد اليوم، صافي الخزينة، قمع عملاء التسويق، والمهام العاجلة.
2. **مواعيد الموظفين (`src/pages/EmployeesPage.tsx`)**: جدول الشيفتات والاجتماعات والإجازات + تسجيل الحضور + دليل الموظفين.
3. **الحسابات والمالية (`src/pages/FinancePage.tsx`)**: دفتر الإيرادات والمصروفات + الفواتير المستحقة + مسير الرواتب الشهري.
4. **التسويق والعملاء (`src/pages/MarketingPage.tsx`)**: الحملات الإعلانية ومؤشر ROAS + العملاء المحتملين (Leads) + خطة المحتوى.
5. **إدارة الشغل والمهام (`src/pages/TasksPage.tsx`)**: المشاريع + لوحة كانبان (Kanban) وعرض جدول.

---

## خطوات الرفع على Supabase و Vercel

### أولاً: تجهيز قاعدة البيانات على Supabase
1. أنشئ مشروعاً جديداً على [Supabase](https://supabase.com).
2. افتح **SQL Editor** من القائمة الجانبية.
3. انسخ محتوى الملف `supabase/setup.sql` بالكامل واضغط **Run** (سينشئ الجداول الـ 9 + الفهارس + تفعيل RLS + البيانات المبدئية).
4. من **Project Settings -> API** انسخ:
   - `Project URL` (`SUPABASE_URL`)
   - `service_role` secret key (`SUPABASE_SERVICE_ROLE_KEY`)

### ثانياً: الرفع على Vercel
1. ارفع المجلد على GitHub (أو عبر `vercel` CLI من داخل المجلد).
2. في إعدادات المشروع على Vercel أضف متغيرات البيئة (Environment Variables):
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. سيستخدم Vercel إعدادات `vercel.json` تلقائياً لبناء الواجهة (`npm run build`) وتشغيل الـ Backend عبر `api/index.js`.

---

## التشغيل المحلي
- بدون `.env` يعمل تلقائياً بقاعدة بيانات SQLite محلية في `data/company.db`.
- مع ملف `.env` (بناءً على `.env.example`) يتصل مباشرة بـ Supabase.

```bash
npm install
npm run build
npm start
```
ثم افتح المتصفح على: `http://localhost:3001`
