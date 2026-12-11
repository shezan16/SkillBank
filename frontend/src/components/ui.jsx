import { useEffect, useState } from 'react'
import { AlertTriangle, Loader2, X } from 'lucide-react'
import { initials } from '../utils/format'

const API_BASE = (import.meta.env.VITE_API_URL || 'https://skillbank-2.onrender.com').replace(/\/+$/, '')

export function resolveMediaUrl(url) {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('data:')) {
    return url
  }
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`
}

const AVATAR_COLORS = [
  'bg-[#DCEBF3] text-[#1E3A8A]',
  'bg-[#F6E3D5] text-[#8A4B22]',
  'bg-[#E4E7F5] text-[#3B3F8F]',
  'bg-[#F3E6EF] text-[#8C3C6B]',
  'bg-[#E3F0E4] text-[#2F6B45]',
]

export function Avatar({ user, size = 40, className = '', ring = false }) {
  const [imgFailed, setImgFailed] = useState(false)
  const name = user?.fullName || 'Student'
  const color = AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length]
  const style = { width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.34)) }
  const resolvedSrc = resolveMediaUrl(user?.profilePicture)

  useEffect(() => {
    setImgFailed(false)
  }, [resolvedSrc])

  if (resolvedSrc && !imgFailed) {
    return (
      <img
        src={resolvedSrc}
        alt={name}
        style={style}
        onError={() => setImgFailed(true)}
        className={`shrink-0 rounded-full object-cover ${ring ? 'ring-2 ring-white' : ''} ${className}`}
      />
    )
  }
  return (
    <span
      style={style}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${color} ${ring ? 'ring-2 ring-white' : ''} ${className}`}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}

export function Spinner({ size = 18, className = '' }) {
  return <Loader2 size={size} className={`animate-spin ${className}`} />
}

export function PageLoader({ label = 'Loading' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-500">
      <Spinner size={26} />
      <p className="text-sm">{label}…</p>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      {Icon ? (
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#F3EEDF] text-navy">
          <Icon size={22} />
        </span>
      ) : null}
      <div>
        <h3 className="font-semibold text-ink">{title}</h3>
        {description ? <p className="max-w-sm mt-1 text-sm text-slate-500">{description}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <span className="grid text-red-600 h-11 w-11 place-items-center rounded-2xl bg-red-50">
        <AlertTriangle size={20} />
      </span>
      <p className="max-w-md text-sm text-slate-600">{message}</p>
      {onRetry ? (
        <button type="button" className="btn-ghost" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </div>
  )
}

export function Modal({ open, onClose, title, children, footer, wide = false }) {
  useEffect(() => {
    if (!open) return undefined
    const handler = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', handler)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handler)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 bg-ink/40 sm:items-center sm:p-4">
      <div
        className={`max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-xl sm:rounded-2xl ${
          wide ? 'sm:max-w-2xl' : 'sm:max-w-md'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <h2 className="text-base font-bold text-ink">{title}</h2>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-slate-500 hover:bg-cream" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer ? <div className="flex justify-end gap-2 px-5 py-3 border-t border-line">{footer}</div> : null}
      </div>
    </div>
  )
}

export function ConfirmDialog({ open, title, description, confirmLabel = 'Confirm', danger = false, onConfirm, onClose, busy }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className={`btn text-white ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-navy hover:bg-deep'}`}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? <Spinner size={16} /> : null}
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-slate-600">{description}</p>
    </Modal>
  )
}

export function Badge({ children, tone = 'neutral' }) {
  const tones = {
    neutral: 'bg-[#F1EFE6] text-slate-600',
    navy: 'bg-navy/10 text-navy',
    sky: 'bg-sky/20 text-[#17607A]',
    green: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700',
  }
  return <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${tones[tone]}`}>{children}</span>
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-line hide-scrollbar">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          onClick={() => onChange(tab.value)}
          className={`-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-semibold transition ${
            active === tab.value
              ? 'border-navy text-navy'
              : 'border-transparent text-slate-500 hover:text-ink'
          }`}
        >
          {tab.label}
          {tab.count !== undefined ? <span className="ml-1.5 text-xs text-slate-400">{tab.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

export function Field({ label, error, children, hint }) {
  return (
    <label className="block">
      {label ? <span className="field-label">{label}</span> : null}
      {children}
      {error ? <span className="block mt-1 text-xs text-red-600">{error}</span> : null}
      {hint ? <span className="block mt-1 text-xs text-slate-400">{hint}</span> : null}
    </label>
  )
}

export function LoadMore({ onClick, loading, label = 'Load more' }) {
  return (
    <div className="flex justify-center py-4">
      <button type="button" className="btn-ghost" onClick={onClick} disabled={loading}>
        {loading ? <Spinner size={16} /> : null}
        {loading ? 'Loading…' : label}
      </button>
    </div>
  )
}