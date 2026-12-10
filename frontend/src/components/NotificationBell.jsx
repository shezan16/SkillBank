import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import { Avatar } from './ui'
import { notificationApi } from '../services/api'
import { timeAgo } from '../utils/format'

function targetFor(notification) {
  switch (notification.type) {
    case 'NEW_MESSAGE':
      return notification.referenceId ? `/messages/${notification.referenceId}` : '/messages'
    case 'CONNECTION_REQUEST':
    case 'CONNECTION_ACCEPTED':
      return '/network'
    case 'SKILL_EXCHANGE_REQUEST':
    case 'SKILL_EXCHANGE_ACCEPTED':
      return '/exchanges'
    case 'PROJECT_APPLICATION':
    case 'PROJECT_APPLICATION_ACCEPTED':
      return notification.referenceId ? `/projects/${notification.referenceId}` : '/projects'
    case 'VERIFICATION_RESULT':
      return '/verification'
    case 'COMMUNITY_JOIN':
      return '/communities'
    default:
      return notification.actor ? `/u/${notification.actor.id}` : '/'
  }
}

export default function NotificationBell({ unread = 0, onRead }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const wrapRef = useRef(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await notificationApi.list(0, 6)
      setItems(data.items || [])
    } catch {
      setError('Could not load notifications.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (open) load()
  }, [open, load])

  useEffect(() => {
    if (!open) return undefined
    const onClick = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false)
    }
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const openItem = async (notification) => {
    if (!notification.read) {
      try {
        await notificationApi.read(notification.id)
        setItems((current) => current.map((item) => (item.id === notification.id ? { ...item, read: true } : item)))
        if (onRead) onRead(1)
      } catch {
        // Navigation still proceeds if the read flag fails.
      }
    }
    setOpen(false)
    navigate(targetFor(notification))
  }

  const readAll = async () => {
    setBusy(true)
    try {
      await notificationApi.readAll()
      setItems((current) => current.map((item) => ({ ...item, read: true })))
      if (onRead) onRead(unread)
    } catch {
      setError('Could not mark notifications as read.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Notifications"
        aria-haspopup="true"
        aria-expanded={open}
        className="relative rounded-lg p-2.5 text-slate-600 hover:bg-white hover:text-navy"
      >
        <Bell size={19} />
        {unread > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-navy px-1 text-[10px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 z-50 mt-2 w-[min(92vw,360px)] overflow-hidden rounded-xl border border-line bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <p className="text-sm font-semibold text-ink">Notifications</p>
            <button
              type="button"
              onClick={readAll}
              disabled={busy || unread === 0}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy disabled:text-slate-300"
            >
              <CheckCheck size={13} /> Mark all read
            </button>
          </div>

          {loading ? (
            <p className="px-3 py-6 text-center text-xs text-slate-500">Loading notifications…</p>
          ) : error ? (
            <div className="px-3 py-4 text-center">
              <p className="text-xs text-slate-500">{error}</p>
              <button type="button" onClick={load} className="mt-2 text-xs font-semibold text-navy">
                Try again
              </button>
            </div>
          ) : items.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-slate-500">No notifications yet.</p>
          ) : (
            <ul className="max-h-[360px] divide-y divide-line overflow-y-auto">
              {items.map((notification) => (
                <li key={notification.id}>
                  <button
                    type="button"
                    onClick={() => openItem(notification)}
                    className={`flex w-full items-start gap-2.5 px-3 py-2.5 text-left hover:bg-cream ${
                      notification.read ? '' : 'bg-[#FBF7EC]'
                    }`}
                  >
                    <Avatar user={notification.actor || { fullName: 'SkillBank' }} size={30} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs leading-snug text-ink">{notification.message}</span>
                      <span className="mt-0.5 block text-[10px] text-slate-400">{timeAgo(notification.createdAt)}</span>
                    </span>
                    {!notification.read ? <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-navy" /> : null}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <Link
            to="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-line px-3 py-2 text-center text-xs font-semibold text-navy hover:bg-cream hover:no-underline"
          >
            See all notifications
          </Link>
        </div>
      ) : null}
    </div>
  )
}
