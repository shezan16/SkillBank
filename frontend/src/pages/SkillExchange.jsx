import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeftRight, Handshake, Sparkles, Star } from 'lucide-react'
import { Avatar, Badge, EmptyState, ErrorState, Modal, PageLoader, Spinner, Tabs } from '../components/ui'
import { exchangeApi, profileApi } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { errorMessage } from '../services/api'
import { timeAgo } from '../utils/format'

export default function SkillExchange() {
  const { user } = useAuth()
  const toast = useToast()
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('matches')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [requestTarget, setRequestTarget] = useState(null)
  const [reviewTarget, setReviewTarget] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data: overview } = await exchangeApi.overview()
      setData(overview)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const setStatus = async (exchange, status) => {
    setBusy(true)
    try {
      await exchangeApi.setStatus(exchange.id, status)
      toast.success(`Exchange ${status.toLowerCase()}`)
      await load()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <div className="card"><PageLoader label="Finding skill matches" /></div>
  if (error) return <div className="card"><ErrorState message={error} onRetry={load} /></div>

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink">Skill Exchange</h1>
          <p className="text-sm text-slate-500">Teach what you know. Learn what you need. Grow together.</p>
        </div>
        <Link to="/profile/edit" className="btn-ghost">Manage my skills</Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Stat icon={Handshake} label="Active exchanges" value={data.exchanges.filter((item) => item.status === 'ACCEPTED').length} />
        <Stat icon={Sparkles} label="Skill matches" value={data.matches.length} />
        <Stat icon={Star} label="Completed" value={data.exchanges.filter((item) => item.status === 'COMPLETED').length} />
      </div>

      <div className="card card-pad pt-1">
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { value: 'matches', label: 'Recommended matches' },
            { value: 'exchanges', label: 'My exchanges', count: data.exchanges.length },
            { value: 'skills', label: 'Popular skills' },
          ]}
        />

        <div className="pt-4">
          {tab === 'matches' ? (
            data.matches.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                title="No matches yet"
                description="Add skills you can teach and skills you want to learn. The system matches you with students who need each other."
                action={<Link to="/profile/edit" className="btn-primary">Add my skills</Link>}
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {data.matches.map((match) => (
                  <div key={match.student.id} className="rounded-xl border border-line p-4">
                    <div className="flex items-start gap-3">
                      <Avatar user={match.student} size={44} />
                      <div className="min-w-0 flex-1">
                        <Link to={`/u/${match.student.id}`} className="block truncate text-sm font-bold text-ink">
                          {match.student.fullName}
                        </Link>
                        <p className="truncate text-[11px] text-slate-500">
                          {[match.student.department, match.student.university].filter(Boolean).join(' • ')}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 space-y-1.5 text-[11px]">
                      <p>
                        <span className="font-semibold text-emerald-700">They can teach you:</span>{' '}
                        <span className="text-slate-600">{match.canTeachYou.join(', ') || '—'}</span>
                      </p>
                      <p>
                        <span className="font-semibold text-navy">You can teach them:</span>{' '}
                        <span className="text-slate-600">{match.youCanTeach.join(', ') || '—'}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn-primary mt-3 w-full py-1.5 text-xs"
                      onClick={() => setRequestTarget(match)}
                    >
                      <ArrowLeftRight size={13} /> Start exchange
                    </button>
                  </div>
                ))}
              </div>
            )
          ) : null}

          {tab === 'exchanges' ? (
            data.exchanges.length === 0 ? (
              <EmptyState icon={Handshake} title="No exchanges yet" description="Start an exchange from a recommended match." />
            ) : (
              <ul className="space-y-3">
                {data.exchanges.map((exchange) => {
                  const other = exchange.incoming ? exchange.requester : exchange.recipient
                  const canReview = exchange.status === 'COMPLETED' && !exchange.reviewRating
                  return (
                    <li key={exchange.id} className="rounded-xl border border-line p-4">
                      <div className="flex flex-wrap items-start gap-3">
                        <Avatar user={other} size={42} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link to={`/u/${other.id}`} className="text-sm font-bold text-ink">
                              {other.fullName}
                            </Link>
                            <ExchangeBadge status={exchange.status} />
                            <span className="text-[10px] text-slate-400">{timeAgo(exchange.createdAt)}</span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600">
                            <strong className="text-emerald-700">{exchange.requester.fullName}</strong> teaches{' '}
                            <strong>{exchange.teachSkill}</strong>, and{' '}
                            <strong className="text-navy">{exchange.recipient.fullName}</strong> teaches{' '}
                            <strong>{exchange.learnSkill}</strong>.
                          </p>
                          {exchange.message ? (
                            <p className="mt-1.5 rounded-lg bg-[#FBF7EC] px-2.5 py-1.5 text-[11px] text-slate-600">
                              “{exchange.message}”
                            </p>
                          ) : null}
                          {exchange.reviewRating ? (
                            <p className="mt-1.5 text-[11px] font-semibold text-amber-600">
                              Reviewed: {'★'.repeat(exchange.reviewRating)} {exchange.reviewComment || ''}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {exchange.status === 'PENDING' && exchange.incoming ? (
                            <>
                              <button type="button" className="btn-primary px-3 py-1 text-xs" disabled={busy} onClick={() => setStatus(exchange, 'ACCEPTED')}>
                                Accept
                              </button>
                              <button type="button" className="btn-ghost px-3 py-1 text-xs" disabled={busy} onClick={() => setStatus(exchange, 'REJECTED')}>
                                Reject
                              </button>
                            </>
                          ) : null}
                          {exchange.status === 'PENDING' && !exchange.incoming ? (
                            <button type="button" className="btn-ghost px-3 py-1 text-xs" disabled={busy} onClick={() => setStatus(exchange, 'CANCELLED')}>
                              Cancel
                            </button>
                          ) : null}
                          {exchange.status === 'ACCEPTED' ? (
                            <>
                              <button type="button" className="btn-primary px-3 py-1 text-xs" disabled={busy} onClick={() => setStatus(exchange, 'COMPLETED')}>
                                Mark completed
                              </button>
                              <button type="button" className="btn-ghost px-3 py-1 text-xs" disabled={busy} onClick={() => setStatus(exchange, 'CANCELLED')}>
                                Cancel
                              </button>
                            </>
                          ) : null}
                          {canReview ? (
                            <button type="button" className="btn-soft px-3 py-1 text-xs" onClick={() => setReviewTarget(exchange)}>
                              Review partner
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )
          ) : null}

          {tab === 'skills' ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {data.popularSkills.map((skill) => (
                <div key={skill.id} className="flex items-center justify-between rounded-xl border border-line px-3 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-ink">{skill.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {skill.teachers} can teach • {skill.learners} want to learn
                    </p>
                  </div>
                  <Link
                    to={`/search?skill=${encodeURIComponent(skill.name)}`}
                    className="btn-ghost px-2.5 py-1 text-[11px]"
                  >
                    Find students
                  </Link>
                </div>
              ))}
              {data.popularSkills.length === 0 ? <p className="text-sm text-slate-500">No skills on the platform yet.</p> : null}
            </div>
          ) : null}
        </div>
      </div>

      <RequestModal
        target={requestTarget}
        onClose={() => setRequestTarget(null)}
        onCreated={() => {
          setRequestTarget(null)
          toast.success('Exchange request sent')
          load()
        }}
      />
      <ReviewModal
        exchange={reviewTarget}
        onClose={() => setReviewTarget(null)}
        onDone={() => {
          setReviewTarget(null)
          load()
        }}
      />
    </div>
  )
}

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#EAF4F9] text-navy">
        <Icon size={18} />
      </span>
      <div>
        <p className="text-lg font-bold leading-tight text-ink">{value}</p>
        <p className="text-[11px] text-slate-500">{label}</p>
      </div>
    </div>
  )
}

function ExchangeBadge({ status }) {
  const tones = {
    PENDING: 'amber',
    ACCEPTED: 'green',
    REJECTED: 'red',
    COMPLETED: 'navy',
    CANCELLED: 'neutral',
  }
  return <Badge tone={tones[status] || 'neutral'}>{status}</Badge>
}

function RequestModal({ target, onClose, onCreated }) {
  const { user } = useAuth()
  const toast = useToast()
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState({ teachSkillId: '', learnSkillId: '', message: '' })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!target) return
    setForm({ teachSkillId: '', learnSkillId: '', message: '' })
    profileApi
      .get(target.student.id)
      .then(({ data }) => setProfile(data))
      .catch(() => setProfile(null))
  }, [target])

  if (!target) return null

  const teacherSkills = (profile?.teachSkills || []).filter((skill) => target.canTeachYou.includes(skill.name))

  const submit = async () => {
    setBusy(true)
    try {
      await exchangeApi.create({
        recipientId: target.student.id,
        teachSkillId: Number(form.teachSkillId),
        learnSkillId: Number(form.learnSkillId),
        message: form.message.trim() || undefined,
      })
      onCreated()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Exchange skills with ${target.student.fullName}`}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="btn-primary"
            onClick={submit}
            disabled={busy || !form.teachSkillId || !form.learnSkillId}
          >
            {busy ? <Spinner size={15} /> : null} Send request
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <label className="block">
          <span className="field-label">You will teach</span>
          <select
            className="field"
            value={form.teachSkillId}
            onChange={(event) => setForm({ ...form, teachSkillId: event.target.value })}
          >
            <option value="">Choose a skill you can teach</option>
            {(user.teachSkills || []).map((skill) => (
              <option key={skill.id} value={skill.id}>{skill.name}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="field-label">You will learn</span>
          <select
            className="field"
            value={form.learnSkillId}
            onChange={(event) => setForm({ ...form, learnSkillId: event.target.value })}
          >
            <option value="">Choose a skill they can teach</option>
            {teacherSkills.map((skill) => (
              <option key={skill.id} value={skill.id}>{skill.name}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="field-label">Message (optional)</span>
          <textarea
            rows={3}
            maxLength={500}
            className="field"
            value={form.message}
            onChange={(event) => setForm({ ...form, message: event.target.value })}
            placeholder="Suggest a time and format for the exchange."
          />
        </label>
      </div>
    </Modal>
  )
}

function ReviewModal({ exchange, onClose, onDone }) {
  const toast = useToast()
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)

  if (!exchange) return null

  const submit = async () => {
    setBusy(true)
    try {
      await exchangeApi.review(exchange.id, { rating, comment })
      toast.success('Thanks for the review')
      onDone()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Review your exchange partner"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="button" className="btn-primary" onClick={submit} disabled={busy}>
            {busy ? <Spinner size={15} /> : null} Submit review
          </button>
        </>
      }
    >
      <label className="block">
        <span className="field-label">Rating</span>
        <select className="field" value={rating} onChange={(event) => setRating(Number(event.target.value))}>
          {[5, 4, 3, 2, 1].map((value) => (
            <option key={value} value={value}>{'★'.repeat(value)} ({value})</option>
          ))}
        </select>
      </label>
      <label className="mt-3 block">
        <span className="field-label">Comment</span>
        <textarea rows={3} maxLength={500} className="field" value={comment} onChange={(event) => setComment(event.target.value)} />
      </label>
    </Modal>
  )
}
