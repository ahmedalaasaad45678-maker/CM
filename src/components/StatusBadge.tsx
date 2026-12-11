interface StatusBadgeProps {
  value: string;
}

const MAP: Record<string, { label: string; cls: string }> = {
  // Employee status
  active: { label: 'نشط', cls: 'badge-green' },
  remote: { label: 'عن بُعد', cls: 'badge-blue' },
  on_leave: { label: 'إجازة', cls: 'badge-amber' },

  // Schedule entry_type
  shift: { label: 'شيفت عمل', cls: 'badge-blue' },
  meeting: { label: 'اجتماع', cls: 'badge-purple' },
  leave: { label: 'إجازة', cls: 'badge-amber' },
  overtime: { label: 'إضافي', cls: 'badge-green' },

  // Attendance
  scheduled: { label: 'مجدول', cls: 'badge-gray' },
  present: { label: 'حاضر', cls: 'badge-green' },
  late: { label: 'متأخر', cls: 'badge-amber' },
  absent: { label: 'غائب', cls: 'badge-red' },
  approved_leave: { label: 'إجازة معتمدة', cls: 'badge-purple' },

  // Finance
  income: { label: 'إيراد', cls: 'badge-green' },
  expense: { label: 'مصروف', cls: 'badge-red' },
  paid: { label: 'مدفوعة', cls: 'badge-green' },
  pending: { label: 'معلقة', cls: 'badge-amber' },
  overdue: { label: 'متأخرة', cls: 'badge-red' },
  receivable: { label: 'مستحق لنا', cls: 'badge-green' },
  payable: { label: 'مستحق علينا', cls: 'badge-amber' },

  // Marketing
  planned: { label: 'مخططة', cls: 'badge-gray' },
  paused: { label: 'متوقفة', cls: 'badge-amber' },
  completed: { label: 'مكتملة', cls: 'badge-blue' },
  new: { label: 'جديد', cls: 'badge-blue' },
  contacted: { label: 'تم التواصل', cls: 'badge-purple' },
  proposal: { label: 'عرض سعر', cls: 'badge-amber' },
  won: { label: 'تم التعاقد', cls: 'badge-green' },
  lost: { label: 'مفقود', cls: 'badge-red' },
  idea: { label: 'فكرة', cls: 'badge-gray' },
  in_production: { label: 'قيد التنفيذ', cls: 'badge-amber' },
  scheduled_post: { label: 'مجدول', cls: 'badge-blue' },
  published: { label: 'منشور', cls: 'badge-green' },

  // Tasks & Priority
  todo: { label: 'قيد الانتظار', cls: 'badge-gray' },
  in_progress: { label: 'شغالين عليه', cls: 'badge-blue' },
  review: { label: 'مراجعة', cls: 'badge-purple' },
  done: { label: 'تم التسليم', cls: 'badge-green' },
  low: { label: 'منخفضة', cls: 'badge-gray' },
  medium: { label: 'متوسطة', cls: 'badge-blue' },
  high: { label: 'عالية', cls: 'badge-amber' },
  urgent: { label: 'عاجل', cls: 'badge-red' },
};

export function StatusBadge({ value }: StatusBadgeProps) {
  const item = MAP[value] ?? { label: value, cls: 'badge-gray' };
  return <span className={`badge ${item.cls}`}>{item.label}</span>;
}
