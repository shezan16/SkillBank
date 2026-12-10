import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Flag,
  GraduationCap,
  Layers,
  MessageSquare,
  ShieldCheck,
  Trash2,
  UserCog,
  Users,
} from 'lucide-react'
import { Avatar, Badge, ConfirmDialog, EmptyState, ErrorState, LoadMore, Modal, PageLoader, Spinner, Tabs } from '../components/ui'
import { adminApi } from '../services/api'
import { useToast } from '../context/ToastContext'
import { errorMessage } from '../services/api'
import { formatDate } from '../utils/format'

export default function Admin() {
  const toast = useToast()
  const [stats, setStats] = useState(null)
  const [tab, setTab] = useState('students')
  const [status, setStatus] = useState('')
  const [students, setStudents] = useState([])
  const [studentPage, setStudentPage] = useState(0)
  const [studentsLast, setStudentsLast] = useState(true)
  const [posts, setPosts] = useState([])
  const [communities, setCommunities] = useState([])
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [rejectTarget, setRejectTarget] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)

  const loadStats = useCallback(async () => {
    try {
      const { data } = await adminApi.stats()
      setStats(data)
    } catch (err) {
      setError(errorMessage(err))
    }
  }, [])

  const loadTab = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      if (tab === 'students') {
        const { data } = await adminApi.students({ status, page: 0, size: 50 })
        setStudents(data.content)
        setStudentPage(0)
        setStudentsLast(data.last)
      } else if (tab === 'posts') {
        const { data } = await adminApi.posts({ page: 0, size: 50 })
        setPosts(data.content)
      } else if (tab === 'communities') {
        const { data } = await adminApi.communities({ page: 0, size: 50 })
        setCommunities(data.content)
      } else {
        const { data } = await adminApi.reports({ page: 0, size: 50 })
        setReports(data.content)
      }
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [tab, status])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  useEffect(() => {
    loadTab()
  }, [loadTab])

  const refresh = async () => {
    await Promise.all([loadStats(), loadTab()])
  }

  const setStudentStatus = async (student, nextStatus, reason) => {
    setBusy(true)
    try {
      await adminApi.setStatus(student.id, nextStatus, reason)
      toast.success(`Account set to ${nextStatus}`)
      setRejectTarget(null)
      await refresh()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const removePost = async () => {
    setBusy(true)
    try {
      await adminApi.removePost(confirm.id)
      toast.success('Post removed')
      setConfirm(null)
      await refresh()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const removeCommunity = async () => {
    setBusy(true)
    try {
      await adminApi.removeCommunity(confirm.id)
      toast.success('Community removed')
      setConfirm(null)
      await refresh()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const resolve = async (report, nextStatus) => {
    try {
      await adminApi.resolveReport(report.id, nextStatus)
      toast.success('Report updated')
      await refresh()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink">Admin dashboard</h1>
          <p className="text-sm text-slate-500">Verify students, moderate content and watch platform health.</p>
        </div>
        <span className="chip"><ShieldCheck size={13} /> Admin only</span>
      </div>

      {stats ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat icon={Users} label="Students" value={stats.totalStudents} />
          <Stat icon={GraduationCap} label="Pending verification" value={stats.pendingVerifications} tone="amber" />
          <Stat icon={ShieldCheck} label="Verified students" value={stats.verifiedStudents} tone="green" />
          <Stat icon={Flag} label="Open reports" value={stats.openReports} tone={stats.openReports ? 'red' : 'navy'} />
          <Stat icon={BookOpen} label="Posts" value={stats.posts} />
          <Stat icon={Layers} label="Communities" value={stats.communities} />
          <Stat icon={MessageSquare} label="Projects" value={stats.projects} />
          <Stat icon={UserCog} label="Suspended" value={stats.suspendedStudents} tone="red" />
        </div>
      ) : null}

      <div className="card card-pad pt-1">
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { value: 'students', label: 'Students' },
            { value: 'posts', label: 'Posts' },
            { value: 'communities', label: 'Communities' },
            { value: 'reports', label: 'Reports', count: stats?.openReports },
          ]}
        />

        {tab === 'students' ? (
          <div className="pt-3">
            <select value={status} onChange={(event) => setStatus(event.target.value)} className="field mb-3 w-56 py-1.5 text-xs">
              <option value="">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="VERIFIED">Verified</option>
              <option value="REJECTED">Rejected</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>
        ) : null}

        <div className="pt-3">
          {loading ? (
            <PageLoader label="Loading admin data" />
          ) : error ? (
            <ErrorState message={error} onRetry={refresh} />
          ) : tab === 'students' ? (
            students.length === 0 ? (
              <EmptyState icon={Users} title="No students" description="No account matches this filter." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead className="border-b border-line text-[10px] uppercase tracking-wide text-slate-400">
                    <tr>
                      <th className="py-2 font-semibold">Student</th>
                      <th className="py-2 font-semibold">University</th>
                      <th className="py-2 font-semibold">Details</th>
                      <th className="py-2 font-semibold">Status</th>
                      <th className="py-2 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {students.map((student) => (
                      <tr key={student.id}>
                        <td className="py-2.5">
                          <div className="flex items-center gap-2">
                            <Avatar user={student} size={30} />
                            <div>
                              <p className="font-semibold text-ink">{student.fullName}</p>
                              <p className="text-[10px] text-slate-500">{student.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 text-slate-600">{student.university || '—'}</td>
                        <td className="py-2.5 text-slate-600">
                          {student.studentId || '—'}
                          <br />
                          <span className="text-[10px] text-slate-400">{student.department}</span>
                        </td>
                        <td className="py-2.5"><StatusBadge status={student.status} /></td>
                        <td className="py-2.5">
                          <div className="flex flex-wrap gap-1">
                            {student.status !== 'VERIFIED' ? (
                              <button type="button" className="btn-primary px-2 py-0.5 text-[10px]" onClick={() => setStudentStatus(student, 'VERIFIED')} disabled={busy}>
                                Verify
                              </button>
                            ) : null}
                            {student.status === 'PENDING' ? (
                              <button type="button" className="btn-ghost px-2 py-0.5 text-[10px]" onClick={() => setRejectTarget(student)} disabled={busy}>
                                Reject
                              </button>
                            ) : null}
                            {student.status !== 'SUSPENDED' ? (
                              <button type="button" className="btn-ghost px-2 py-0.5 text-[10px] text-red-600" onClick={() => setStudentStatus(student, 'SUSPENDED')} disabled={busy}>
                                Suspend
                              </button>
                            ) : (
                              <button type="button" className="btn-ghost px-2 py-0.5 text-[10px]" onClick={() => setStudentStatus(student, 'VERIFIED')} disabled={busy}>
                                Reinstate
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : tab === 'posts' ? (
            posts.length === 0 ? (
              <EmptyState title="No posts" />
            ) : (
              <ul className="divide-y divide-line">
                {posts.map((post) => (
                  <li key={post.id} className="flex items-start gap-3 py-3">
                    <Avatar user={post.author} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-ink">
                        {post.author.fullName} <span className="font-normal text-slate-400">• {formatDate(post.createdAt)}</span>
                      </p>
                      <p className="line-clamp-2 text-xs text-slate-600">{post.content}</p>
                    </div>
                    <button type="button" className="rounded p-1 text-slate-400 hover:text-red-600" onClick={() => setConfirm({ type: 'post', id: post.id })} aria-label="Delete post">
                      <Trash2 size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : tab === 'communities' ? (
            communities.length === 0 ? (
              <EmptyState title="No communities" />
            ) : (
              <ul className="divide-y divide-line">
                {communities.map((community) => (
                  <li key={community.id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <Link to={`/communities/${community.id}`} className="text-xs font-semibold text-ink">{community.name}</Link>
                      <p className="text-[10px] text-slate-500">{community.memberCount} members • {community.category || 'General'}</p>
                    </div>
                    <button type="button" className="rounded p-1 text-slate-400 hover:text-red-600" onClick={() => setConfirm({ type: 'community', id: community.id })} aria-label="Delete community">
                      <Trash2 size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : reports.length === 0 ? (
            <EmptyState icon={Flag} title="No reports" description="Reported content appears here for review." />
          ) : (
            <ul className="divide-y divide-line">
              {reports.map((report) => (
                <li key={report.id} className="py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="amber">{report.targetType}</Badge>
                    <span className="text-xs font-semibold text-ink">#{report.targetId}</span>
                    <Badge tone={report.status === 'OPEN' ? 'red' : 'neutral'}>{report.status}</Badge>
                    <span className="text-[10px] text-slate-400">
                      Reported by {report.reporterName} • {formatDate(report.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{report.reason}</p>
                  {report.status === 'OPEN' ? (
                    <div className="mt-1.5 flex gap-2">
                      <button type="button" className="btn-primary px-2.5 py-0.5 text-[10px]" onClick={() => resolve(report, 'RESOLVED')}>
                        Mark resolved
                      </button>
                      <button type="button" className="btn-ghost px-2.5 py-0.5 text-[10px]" onClick={() => resolve(report, 'DISMISSED')}>
                        Dismiss
                      </button>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <RejectModal
        student={rejectTarget}
        busy={busy}
        onClose={() => setRejectTarget(null)}
        onConfirm={(reason) => setStudentStatus(rejectTarget, 'REJECTED', reason)}
      />

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.type === 'community' ? 'Delete this community?' : 'Delete this post?'}
        description="This action removes the content for every student."
        confirmLabel="Delete"
        danger
        busy={busy}
        onClose={() => setConfirm(null)}
        onConfirm={confirm?.type === 'community' ? removeCommunity : removePost}
      />
    </div>
  )
}

function Stat({ icon: Icon, label, value, tone = 'navy' }) {
  const tones = {
    navy: 'bg-[#EAF4F9] text-navy',
    amber: 'bg-amber-50 text-amber-600',
    green: 'bg-emerald-50 text-emerald-600',
    red: 'bg-red-50 text-red-600',
  }
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={`grid h-9 w-9 place-items-center rounded-xl ${tones[tone]}`}>
        <Icon size={17} />
      </span>
      <div>
        <p className="text-lg font-bold leading-tight text-ink">{value}</p>
        <p className="text-[11px] text-slate-500">{label}</p>
      </div>
    </div>
  )
}

function StatusBadge({ status }) {
  const tones = { PENDING: 'amber', VERIFIED: 'green', REJECTED: 'red', SUSPENDED: 'red' }
  return <Badge tone={tones[status] || 'neutral'}>{status}</Badge>
}

function RejectModal({ student, onClose, onConfirm, busy }) {
  const [reason, setReason] = useState('')

  useEffect(() => setReason(''), [student])

  return (
    <Modal
      open={Boolean(student)}
      onClose={onClose}
      title={`Reject verification for ${student?.fullName || ''}`}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="button" className="btn bg-red-600 text-white hover:bg-red-700" onClick={() => onConfirm(reason.trim())} disabled={busy || reason.trim().length < 5}>
            {busy ? <Spinner size={15} /> : null} Reject verification
          </button>
        </>
      }
    >
      <label className="block">
        <span className="field-label">Reason (shown to the student)</span>
        <textarea rows={3} maxLength={255} className="field" value={reason} onChange={(event) => setReason(event.target.value)} />
      </label>
    </Modal>
  )
}
