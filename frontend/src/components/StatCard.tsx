import { TrendingUp } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { CountUp } from './CountUp';
import { Spark } from './Spark';

interface Props {
  label: string;
  value: string | number;
  icon: LucideIcon;
  /** Optional tint color for the icon badge — defaults to brand. */
  tint?: 'brand' | 'violet' | 'emerald' | 'amber' | 'rose' | 'blue';
  trend?: string;
  trendUp?: boolean;
  spark?: number[];
  suffix?: string;
}

const TINTS: Record<NonNullable<Props['tint']>, { bg: string; text: string; stroke: string }> = {
  brand:   { bg: 'bg-brand-50',   text: 'text-brand-700',   stroke: '#5346f5' },
  violet:  { bg: 'bg-violet-50',  text: 'text-violet-700',  stroke: '#7c3aed' },
  emerald: { bg: 'bg-emerald-50', text: 'text-emerald-700', stroke: '#059669' },
  amber:   { bg: 'bg-amber-50',   text: 'text-amber-700',   stroke: '#d97706' },
  rose:    { bg: 'bg-rose-50',    text: 'text-rose-700',    stroke: '#e11d48' },
  blue:    { bg: 'bg-blue-50',    text: 'text-blue-700',    stroke: '#2563eb' },
};

export function StatCard({
  label,
  value,
  icon: Icon,
  tint = 'brand',
  trend,
  trendUp,
  spark,
  suffix,
}: Props) {
  const t = TINTS[tint];
  const numericValue = typeof value === 'number' ? value : Number(value) || 0;
  const isNumber = typeof value === 'number' || /^[\d.]+$/.test(String(value));

  return (
    <div className="card-hover relative overflow-hidden p-5 animate-fade-in">
      <div className="flex items-start justify-between">
        <span className="text-[10.5px] font-medium uppercase tracking-[0.07em] text-ink-3">
          {label}
        </span>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${t.bg} ${t.text}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="text-[32px] font-semibold tracking-tight text-ink-1 leading-none">
          {isNumber ? <CountUp value={numericValue} suffix={suffix} /> : value}
        </span>
      </div>
      <div className="mt-3 flex items-end justify-between gap-2">
        {trend ? (
          <span
            className={`inline-flex items-center gap-1 text-[11.5px] font-medium ${
              trendUp ? 'text-emerald-600' : 'text-ink-3'
            }`}
          >
            <TrendingUp className={`h-3 w-3 ${trendUp ? '' : 'scale-y-[-1]'}`} />
            {trend}
          </span>
        ) : (
          <span />
        )}
        {spark && spark.length > 0 && (
          <Spark data={spark} width={86} height={28} color={t.stroke} />
        )}
      </div>
    </div>
  );
}
