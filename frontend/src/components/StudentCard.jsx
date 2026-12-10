import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Plus, UserPlus } from 'lucide-react'
import { Avatar, Spinner } from './ui'
import { networkApi } from '../services/api'
import { useToast } from '../context/ToastContext'

export default function StudentCard({ student, onChanged, compact = false }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [state, setState] = useState({
    relationship: student.relationship || 'NONE',
    following: Boolean(student.following),
  })

  const connect = async () => {
    setBusy(true)
    try {
      await networkApi.request(student.id)
      setState((current) => ({ ...current, relationship: 'PENDING' }))
      toast.success(`Connection request sent to ${student.fullName}`)
      onChanged?.()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not send the request')
    } finally {
      setBusy(false)
    }
  }

  const toggleFollow = async () => {
    setBusy(true)
    try {
      if (state.following) {
        await networkApi.unfollow(student.id)
      } else {
        await networkApi.follow(student.id)
      }
      setState((current) => ({ ...current, following: !current.following }))
      onChanged?.()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update follow')
    } finally {
      setBusy(false)
    }
  }

  const connected = state.relationship === 'CONNECTED'
  const pending = state.relationship === 'PENDING'
  const self = state.relationship === 'SELF'

  return (
    <div className={compact ? 'flex items-start gap-3 py-3' : 'flex flex-col gap-3'}>
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <Link to={`/u/${student.id}`} aria-label={student.fullName}>
          <Avatar user={student} size={compact ? 40 : 44} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link to={`/u/${student.id}`} className="block truncate text-sm font-semibold text-ink hover:text-navy hover:underline">
            {student.fullName}
          </Link>
          <p className="truncate text-[11px] text-slate-500">
            {[student.department, student.university].filter(Boolean).join(' • ')}
          </p>
          {student.semester ? <p className="text-[11px] text-slate-400">Semester {student.semester}</p> : null}
          {student.teachSkills?.length ? (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {student.teachSkills.slice(0, 2).map((skill) => (
                <span key={skill} className="chip py-0.5 text-[10px]">
                  {skill}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      {!self ? (
        <div className={compact ? 'flex shrink-0 flex-col gap-1' : 'flex gap-2'}>
          <button
            type="button"
            onClick={connect}
            disabled={busy || connected || pending}
            className={`btn px-3 py-1 text-xs ${
              connected || pending ? 'border border-line bg-white text-slate-500' : 'bg-navy text-white hover:bg-deep'
            }`}
          >
            {busy ? <Spinner size={13} /> : connected ? <Check size={13} /> : pending ? null : <UserPlus size={13} />}
            {connected ? 'Connected' : pending ? 'Pending' : 'Connect'}
          </button>
          <button
            type="button"
            onClick={toggleFollow}
            disabled={busy}
            className={`btn px-3 py-1 text-xs ${
              state.following ? 'border border-line bg-white text-slate-600' : 'border border-line bg-white text-navy hover:bg-cream'
            }`}
          >
            {state.following ? 'Following' : 'Follow'}
          </button>
        </div>
      ) : (
        <span className="chip shrink-0">You</span>
      )}
    </div>
  )
}

export function PersonRow({ student }) {
  return (
    <Link
      to={`/u/${student.id}`}
      className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-cream hover:no-underline"
    >
      <Avatar user={student} size={36} />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-ink">{student.fullName}</p>
        <p className="truncate text-[11px] text-slate-500">{student.university}</p>
      </div>
      <Plus size={15} className="ml-auto text-slate-400" />
    </Link>
  )
}
