import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import type { WarningItem } from '../lib/types'

export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={cx('rounded-2xl border border-slate-200 bg-white p-5 shadow-card', className)}>{children}</section>
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900">{title}</h1>
        {subtitle && <p className="mt-1 max-w-3xl text-sm text-slate-600">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  const variants = {
    primary: 'bg-teal-500 text-white hover:bg-teal-400 disabled:bg-slate-300',
    secondary: 'bg-navy-900 text-white hover:bg-navy-800 disabled:bg-slate-300',
    ghost: 'border border-slate-300 bg-white text-navy-900 hover:bg-slate-50',
    danger: 'bg-rose-600 text-white hover:bg-rose-500',
  }
  return (
    <button
      className={cx('inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed', variants[variant], className)}
      {...props}
    />
  )
}

export function Field({ label, hint, children, className = '' }: {
  label: string
  hint?: string
  children: ReactNode
  className?: string
}) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  )
}

const inputClass = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20'

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(inputClass, props.className)} />
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cx(inputClass, props.className)} />
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx(inputClass, props.className)} />
}

export function Badge({ children, tone = 'slate' }: { children: ReactNode; tone?: 'slate' | 'green' | 'amber' | 'red' | 'teal' }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700',
    green: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-700',
    red: 'bg-rose-100 text-rose-700',
    teal: 'bg-teal-500/15 text-teal-700',
  }
  return <span className={cx('inline-flex rounded-full px-2.5 py-1 text-xs font-semibold', tones[tone])}>{children}</span>
}

export function VerificationBadge({ status }: { status?: string | null }) {
  if (status === 'verified') return <Badge tone="green">Verified specification</Badge>
  if (status === 'needs_verification') return <Badge tone="amber">Needs verification</Badge>
  return <Badge tone="slate">{status || 'Status not recorded'}</Badge>
}

export function WarningList({ warnings }: { warnings: WarningItem[] }) {
  if (!warnings.length) {
    return (
      <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
        <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
        <span>No verification warnings returned for this calculation. Confirm the manufacturer datasheet before procurement.</span>
      </div>
    )
  }
  return (
    <div className="space-y-2">
      {warnings.map((warning, index) => {
        const tone = warning.severity === 'error'
          ? 'border-rose-200 bg-rose-50 text-rose-800'
          : warning.severity === 'warning'
            ? 'border-amber-200 bg-amber-50 text-amber-800'
            : 'border-sky-200 bg-sky-50 text-sky-800'
        const Icon = warning.severity === 'error' ? AlertTriangle : warning.severity === 'warning' ? AlertTriangle : Info
        return (
          <div key={`${warning.field}-${index}`} className={cx('flex items-start gap-2 rounded-lg border p-3 text-sm', tone)}>
            <Icon size={16} className="mt-0.5 shrink-0" />
            <div>
              <span className="font-semibold capitalize">{warning.severity}</span>
              {warning.field && <span className="opacity-70"> · {warning.field}</span>}
              <p className="mt-0.5">{warning.message}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
      <div className="flex items-start gap-2">
        <AlertTriangle size={16} className="mt-0.5 shrink-0" />
        <span>{message}</span>
      </div>
    </div>
  )
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <div className="py-10 text-center text-sm text-slate-500">{label}</div>
}

export function StatCard({ label, value, sublabel, tone = 'navy' }: {
  label: string
  value: string
  sublabel?: string
  tone?: 'navy' | 'teal' | 'amber'
}) {
  const accent = tone === 'teal' ? 'text-teal-500' : tone === 'amber' ? 'text-amber-500' : 'text-navy-900'
  return (
    <Card>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className={cx('mt-2 text-2xl font-bold', accent)}>{value}</p>
      {sublabel && <p className="mt-1 text-xs text-slate-500">{sublabel}</p>}
    </Card>
  )
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
      <p className="font-semibold text-navy-900">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">{description}</p>
    </div>
  )
}

export function KeyValue({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-100 py-2 text-sm last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-navy-900">{value}</span>
    </div>
  )
}
