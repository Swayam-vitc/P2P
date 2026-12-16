import React from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { clsx } from 'clsx';

export function Card({
  children,
  className = '',
  glow = false,
}: {
  children: React.ReactNode;
  className?: string;
  glow?: boolean;
}) {
  return (
    <div
      className={clsx(
        'rounded-2xl border border-border-subtle bg-bg-card p-5 sm:p-6 transition-colors',
        'dark:shadow-card-dark shadow-card-light',
        glow && 'ring-1 ring-amber-500/25 shadow-amber-glow',
        className
      )}
    >
      {children}
    </div>
  );
}

export function Eyebrow({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-500',
        className
      )}
    >
      {children}
    </span>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
          {title}
        </h1>
        {description && <p className="text-sm text-text-secondary max-w-2xl">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  subtext,
  icon,
  tone = 'amber',
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  tone?: 'amber' | 'green' | 'red' | 'blue';
}) {
  const toneClasses = {
    amber: 'bg-amber-500/12 text-amber-500 border-amber-500/20',
    green: 'bg-emerald-500/12 text-emerald-500 border-emerald-500/20',
    red: 'bg-rose-500/12 text-rose-500 border-rose-500/20',
    blue: 'bg-sky-500/12 text-sky-500 border-sky-500/20',
  }[tone];

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-text-muted">{label}</p>
          <p className="font-display text-2xl sm:text-3xl font-bold text-text-primary">{value}</p>
          {subtext && <p className="text-xs text-text-secondary">{subtext}</p>}
        </div>
        <div className={clsx('flex h-10 w-10 items-center justify-center rounded-xl border', toneClasses)}>
          {icon}
        </div>
      </div>
    </Card>
  );
}

export function Badge({
  children,
  variant = 'neutral',
  className = '',
}: {
  children: React.ReactNode;
  variant?: 'amber' | 'green' | 'red' | 'blue' | 'neutral';
  className?: string;
}) {
  const styles = {
    amber: 'bg-amber-500/15 text-amber-500 border-amber-500/30',
    green: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
    red: 'bg-rose-500/15 text-rose-500 border-rose-500/30',
    blue: 'bg-sky-500/15 text-sky-500 border-sky-500/30',
    neutral: 'bg-bg-subtle text-text-secondary border-border-subtle',
  }[variant];

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        styles,
        className
      )}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  disabled,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}) {
  const variants = {
    primary: 'bg-amber-500 text-zinc-950 hover:bg-amber-400 font-semibold shadow-sm',
    secondary: 'border border-border-strong bg-bg-elevated text-text-primary hover:bg-bg-subtle font-medium',
    ghost: 'text-text-secondary hover:text-text-primary hover:bg-bg-subtle font-medium',
    danger: 'bg-rose-500/15 text-rose-500 border border-rose-500/30 hover:bg-rose-500/25 font-medium',
  }[variant];

  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2.5 text-sm rounded-xl',
    lg: 'px-6 py-3 text-sm rounded-xl',
  }[size];

  return (
    <button
      disabled={disabled || loading}
      className={clsx(
        'inline-flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:pointer-events-none',
        variants,
        sizes,
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function ReadinessRing({
  score,
  size = 148,
  label = 'Readiness',
}: {
  score: number;
  size?: number;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, score));
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const color = clamped >= 75 ? '#10b981' : clamped >= 50 ? '#f59e0b' : '#f43f5e';

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-border-subtle"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-3xl font-extrabold text-text-primary">{clamped}</span>
        <span className="text-[11px] uppercase tracking-wider text-text-muted">{label}</span>
      </div>
    </div>
  );
}

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <Card className="animate-pulse space-y-3">
      <div className="h-4 w-1/3 rounded bg-bg-subtle" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div key={idx} className="h-3 w-full rounded bg-bg-subtle" />
      ))}
    </Card>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/12 text-amber-500 border border-amber-500/25">
        {icon}
      </div>
      <h3 className="font-display text-lg font-bold text-text-primary mb-1.5">{title}</h3>
      <p className="text-sm text-text-secondary max-w-md mb-5">{description}</p>
      {action}
    </Card>
  );
}
