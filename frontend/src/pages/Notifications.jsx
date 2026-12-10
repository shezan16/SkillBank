import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import { Avatar, EmptyState, ErrorState, LoadMore, PageLoader } from '../components/ui'
import { notificationApi } from '../services/api'
import { useToast } from '../context/ToastContext'
import { errorMessage } from '../services/api'
import { timeAgo } from '../utils/format'

const TITLES = {
  POST_LIKE: 'Post likes',
  POST_COMMENT: 'Post comments',
  CONNECTION_REQUEST: 'Connection requests',
  CONNECTION_ACCEPTED: 'Connections',
  NEW_MESSAGE: 'Messages',
  SKILL_EXCHANGE_REQUEST: 'Skill exchange',
  SKILL_EXCHANGE_ACCEPTED: 'Skill exchange',
  PROJECT_APPLICATION: 'Project applications',
  PROJECT_APPLICATION_ACCEPTED: 'Projects',
  COMMUNITY_JOIN: 'Communities',
  VERIFICATION_RESULT: 'Account verification',
}

export default function Notifications() {
  const navigate = useNavigate()
  const toast = useToast()
  const [page, setPage] = useState(0)
  const [items, setItems] = useState([])
  const [unread, setUnread] = useState(0)
  const [last, setLast] = useState(true)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')

  const load = async (nextPage = 0, append = false) => {
    if (append) setLoadingMore(true)
    else setLoading(true)
    setError('')
    try {
      const { data } = await notificationApi.list(nextPage, 20)
      setItems((current) => (append ? [...current, ...data.items] : data.items))
      setUnread(data.unreadCount)
      setLast(data.last)
      setPage(nextPage)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }

  useEffect(() => {
    load(0)
  }, [])

  const open = async (notification) => {
    if (!notification.read) {
      try {
        await notificationApi.read(notification.id)
        setItems((current) => current.map((item) => (item.id === notification.id ? { ...item, read: true } : item)))
        setUnread((count) => Math.max(0, count - 1))
      } catch (error) {
        toast.error(errorMessage(error))
      }
    }
    switch (notification.type) {
      case 'NEW_MESSAGE':
        navigate(notification.referenceId ? `/messages/${notification.referenceId}` : '/messages')
        break
      case 'CONNECTION_REQUEST':
      case 'CONNECTION_ACCEPTED':
        navigate('/network')
        break
      case 'SKILL_EXCHANGE_REQUEST':
      case 'SKILL_EXCHANGE_ACCEPTED':
        navigate('/exchanges')
        break
      case 'PROJECT_APPLICATION':
      case 'PROJECT_APPLICATION_ACCEPTED':
        navigate(notification.referenceId ? `/projects/${notification.referenceId}` : '/projects')
        break
      case 'VERIFICATION_RESULT':
        navigate('/verification')
        break
      case 'COMMUNITY_JOIN':
        navigate('/communities')
        break
      default:
        navigate(notification.actor ? `/u/${notification.actor.id}` : '/')
    }
  }

  const readAll = async () => {
    try {
      await notificationApi.readAll()
      setItems((current) => current.map((item) => ({ ...item, read: true })))
      setUnread(0)
      toast.success('All notifications marked as read')
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink">Notifications</h1>
          <p className="text-sm text-slate-500">{unread} unread</p>
        </div>
        <button type="button" className="btn-ghost" onClick={readAll} disabled={unread === 0}>
          <CheckCheck size={15} /> Mark all as read
        </button>
      </div>

      <div className="card">
        {loading ? (
          <PageLoader label="Loading notifications" />
        ) : error ? (
          <ErrorState message={error} onRetry={() => load(0)} />
        ) : items.length === 0 ? (
          <EmptyState icon={Bell} title="No notifications yet" description="Likes, comments, requests and messages appear here." />
        ) : (
          <>
            <ul className="divide-y divide-line">
              {items.map((notification) => (
                <li key={notification.id}>
                  <button
                    type="button"
                    onClick={() => open(notification)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-cream ${
                      notification.read ? '' : 'bg-[#FBF7EC]'
                    }`}
                  >
                    <Avatar user={notification.actor || { fullName: 'SkillBank' }} size={38} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        {TITLES[notification.type] || 'Activity'}
                      </p>
                      <p className="mt-0.5 text-sm text-ink">{notification.message}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{timeAgo(notification.createdAt)}</p>
                    </div>
                    {!notification.read ? <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-navy" /> : null}
                  </button>
                </li>
              ))}
            </ul>
            {!last ? (
              <LoadMore onClick={() => load(page + 1, true)} loading={loadingMore} label="Load older notifications" />
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}
