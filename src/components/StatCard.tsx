import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: ReactNode;
  tone?: 'blue' | 'green' | 'amber' | 'red' | 'purple';
}

const TONE_STYLES: Record<NonNullable<StatCardProps['tone']>, { bg: string; color: string }> = {
  blue: { bg: '#eff6ff', color: '#2563eb' },
  green: { bg: '#ecfdf5', color: '#059669' },
  amber: { bg: '#fffbeb', color: '#d97706' },
  red: { bg: '#fef2f2', color: '#dc2626' },
  purple: { bg: '#f5f3ff', color: '#7c3aed' },
};

export function StatCard({ label, value, hint, icon, tone = 'blue' }: StatCardProps) {
  const style = TONE_STYLES[tone];
  return (
    <div className="stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {hint && <div className="stat-hint">{hint}</div>}
      </div>
      <div className="stat-icon" style={{ background: style.bg, color: style.color }}>
        {icon}
      </div>
    </div>
  );
}
