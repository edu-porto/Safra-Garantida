import type { ReactNode } from 'react';

interface StatCardProps {
  value: ReactNode;
  label: ReactNode;
  source?: string;
  tone?: 'default' | 'accent' | 'warn';
}

export function StatCard({ value, label, source, tone = 'default' }: StatCardProps) {
  return (
    <div className={`stat stat--${tone}`}>
      <div className="stat__value">{value}</div>
      <div className="stat__label">{label}</div>
      {source && <div className="stat__source">{source}</div>}
    </div>
  );
}
