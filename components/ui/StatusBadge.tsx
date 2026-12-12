import type { ReactNode } from 'react';

export type StatusBadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface StatusBadgeProps {
  variant: StatusBadgeVariant;
  label: string;
  icon?: ReactNode;
}

const VARIANT_STYLES: Record<StatusBadgeVariant, string> = {
  success: 'bg-success-soft text-success',
  warning: 'bg-amber-50 text-amber-800 border border-amber-300/60',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-glacier-soft text-glacier',
  neutral: 'bg-mist text-slate',
};

export function StatusBadge({ variant, label, icon }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[2px] px-2 py-0.5 text-xs font-semibold ${VARIANT_STYLES[variant]}`}
    >
      {icon ? <span className="shrink-0" aria-hidden="true">{icon}</span> : null}
      <span>{label}</span>
    </span>
  );
}
