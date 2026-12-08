import type { ReactNode } from 'react';
import { Card } from '../ui/Card';

export interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon?: ReactNode;
  accent?: 'blue' | 'emerald' | 'amber' | 'slate';
}

export function StatCard({ label, value, helper, icon }: StatCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{label}</p>
          <p className="text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums dark:text-zinc-100">
            {value}
          </p>
          {helper && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{helper}</p>
          )}
        </div>
        {icon && (
          <div className="rounded-lg border border-stone-200/80 bg-stone-50 p-2 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-400">
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}
