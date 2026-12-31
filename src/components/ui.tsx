import type { ReactNode } from 'react'
import { X } from 'lucide-react'

export const inputClass =
  'w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-xs text-[#111827] outline-none focus:border-[#058c59] disabled:bg-slate-50'
export const primaryButton =
  'inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#04784c] disabled:opacity-60 cursor-pointer'
export const plainButton =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#d1d5db] bg-white px-3.5 py-2 text-xs font-semibold text-[#374151] hover:bg-slate-50 disabled:opacity-60 cursor-pointer'
export const dangerButton =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer'
export const smallButton =
  'rounded-md border border-[#e5e7eb] bg-white px-2.5 py-1 text-[11px] font-medium text-[#374151] hover:bg-slate-50 disabled:opacity-60 cursor-pointer'

export function PageHeader({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">{title}</h1>
        {subtitle && <p className="mt-1 text-xs text-[#6b7280]">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

export function Tabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { key: T; label: string }[]
  active: T
  onChange: (key: T) => void
}) {
  return (
    <div className="inline-flex max-w-full flex-wrap rounded-lg border border-[#e5e7eb] bg-white p-1">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          onClick={() => onChange(tab.key)}
          className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            active === tab.key
              ? 'bg-[#e9f7f0] text-[#058c59]'
              : 'text-[#6b7280] hover:text-[#111827]'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

export function Notice({ error, message }: { error?: string; message?: string }) {
  return (
    <>
      {message && (
        <div
          role="status"
          className="rounded-lg border border-[#058c59]/25 bg-[#e9f7f0] px-4 py-3 text-xs font-medium text-[#055e3c]"
        >
          {message}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {error}
        </div>
      )}
    </>
  )
}

const BADGE_TONES = {
  green: 'bg-[#e9f7f0] text-[#058c59]',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-red-50 text-red-700',
  gray: 'bg-slate-100 text-[#4b5563]',
}

export function Badge({
  tone = 'gray',
  children,
}: {
  tone?: keyof typeof BADGE_TONES
  children: ReactNode
}) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${BADGE_TONES[tone]}`}
    >
      {children}
    </span>
  )
}

export function statusTone(status?: string | null): keyof typeof BADGE_TONES {
  const value = (status ?? '').toLowerCase()
  if (value.includes('reject') || value.includes('cancel')) return 'red'
  if (value.includes('pending') || value.includes('submitted')) return 'amber'
  if (value.includes('approve') || value === 'active') return 'green'
  return 'gray'
}

export function StatusBadge({ status }: { status?: string | null }) {
  const text = (status ?? '').replaceAll('_', ' ').toLowerCase()
  return (
    <Badge tone={statusTone(status)}>
      {text ? text[0].toUpperCase() + text.slice(1) : '-'}
    </Badge>
  )
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#e5e7eb] bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-[#f1f5f9] px-6 py-4">
          <h2 className="text-base font-bold text-[#111827]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1 text-[#6b7280] hover:bg-slate-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '-'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}
