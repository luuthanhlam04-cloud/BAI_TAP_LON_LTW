import type { ReactNode } from 'react';
import { Card } from '../ui/Card';

export interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon?: ReactNode;
  accent?: 'blue' | 'emerald' | 'amber' | 'slate';
}

const ACCENT_CLASSES = {
  blue: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

export function StatCard({
  label,
  value,
  helper,
  icon,
  accent = 'blue',
}: StatCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{value}</p>
          {helper && (
            <p className="text-xs text-slate-500 dark:text-slate-400">{helper}</p>
          )}
        </div>
        {icon && (
          <div className={`rounded-xl p-2.5 ${ACCENT_CLASSES[accent]}`}>{icon}</div>
        )}
      </div>
    </Card>
  );
}
