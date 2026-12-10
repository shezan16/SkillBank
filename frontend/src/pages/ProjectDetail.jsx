import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Check, Trash2, UserMinus, Users, X } from 'lucide-react'
import { Avatar, Badge, ConfirmDialog, EmptyState, ErrorState, Modal, PageLoader, Spinner } from '../components/ui'
import { projectApi } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { errorMessage } from '../services/api'
import { formatDate, timeAgo } from '../utils/format'

export default function ProjectDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [applyOpen, setApplyOpen] = useState(false)
  const [applyMessage, setApplyMessage] = useState('I would like to join this project and can help with the required skills.')
  const [busy, setBusy] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [confirmMember, setConfirmMember] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await projectApi.get(id)
      setProject(data)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const apply = async () => {
    setBusy(true)
    try {
      await projectApi.apply(id, applyMessage.trim())
      setApplyOpen(false)
      toast.success('Application sent')
      load()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const decide = async (application, accept) => {
    setBusy(true)
    try {
      await projectApi.decide(id, application.id, accept)
      toast.success(accept ? 'Applicant added to the team' : 'Application rejected')
      load()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const changeStatus = async (status) => {
    try {
      await projectApi.setStatus(id, status)
      toast.success('Project status updated')
      load()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const removeMember = async () => {
    if (!confirmMember) return
    setBusy(true)
    try {
      await projectApi.removeMember(id, confirmMember.user.id)
      toast.success('Member removed')
      setConfirmMember(null)
      load()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await projectApi.remove(id)
      toast.success('Project deleted')
      navigate('/projects')
    } catch (err) {
      toast.error(errorMessage(err))
      setBusy(false)
    }
  }

  if (loading) return <div className="card"><PageLoader label="Loading project" /></div>
  if (error) return <div className="card"><ErrorState message={error} onRetry={load} /></div>

  const pending = project.applications.filter((application) => application.status === 'PENDING')
  const decided = project.applications.filter((application) => application.status !== 'PENDING')
  const canApply =
    project.status === 'OPEN' && !project.ownerViewer && !project.memberViewer && !project.myApplicationStatus

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <Link to="/projects" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-navy">
        <ArrowLeft size={13} /> All projects
      </Link>

      <section className="card card-pad">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-2xl font-bold text-ink">{project.title}</h1>
              <Badge tone={project.status === 'OPEN' ? 'green' : project.status === 'CANCELLED' ? 'red' : 'navy'}>
                {project.status.replace('_', ' ')}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Published by {project.owner.fullName} • {timeAgo(project.createdAt)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canApply ? (
              <button type="button" className="btn-primary" onClick={() => setApplyOpen(true)}>Apply to join</button>
            ) : null}
            {project.myApplicationStatus ? <span className="chip">Application: {project.myApplicationStatus}</span> : null}
            {project.ownerViewer ? (
              <>
                <select
                  className="field py-1.5 text-xs"
                  value={project.status}
                  onChange={(event) => changeStatus(event.target.value)}
                  aria-label="Project status"
                >
                  <option value="OPEN">Open</option>
                  <option value="IN_PROGRESS">In progress</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
                <button type="button" className="btn-ghost text-red-600" onClick={() => setDeleteOpen(true)}>
                  <Trash2 size={14} /> Delete
                </button>
              </>
            ) : null}
          </div>
        </div>

        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{project.description}</p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {project.requiredSkills.map((skill) => <span key={skill} className="chip">{skill}</span>)}
        </div>

        <dl className="mt-4 grid gap-3 border-t border-line pt-3 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-slate-500">Team</dt>
            <dd className="mt-0.5 font-semibold text-ink">{project.memberCount} of {project.teamSize} members</dd>
          </div>
          <div>
            <dt className="text-slate-500">Application deadline</dt>
            <dd className="mt-0.5 flex items-center gap-1 font-semibold text-ink">
              <CalendarDays size={12} /> {formatDate(project.deadline)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Open spots</dt>
            <dd className="mt-0.5 font-semibold text-ink">{Math.max(0, project.teamSize - project.memberCount)}</dd>
          </div>
        </dl>
      </section>

      <section className="card card-pad">
        <h2 className="section-title">Team members</h2>
        <ul className="mt-2 divide-y divide-line">
          {project.members.map((member) => (
            <li key={member.id} className="flex items-center gap-3 py-2.5">
              <Avatar user={member.user} size={36} />
              <div className="min-w-0 flex-1">
                <Link to={`/u/${member.user.id}`} className="text-sm font-semibold text-ink">{member.user.fullName}</Link>
                <p className="truncate text-[11px] text-slate-500">{member.user.university}</p>
              </div>
              <Badge tone={member.role === 'OWNER' ? 'navy' : 'neutral'}>{member.role}</Badge>
              {project.ownerViewer && member.user.id !== user.id ? (
                <button
                  type="button"
                  className="rounded p-1 text-slate-400 hover:text-red-600"
                  onClick={() => setConfirmMember(member)}
                  aria-label="Remove member"
                >
                  <UserMinus size={14} />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      {project.ownerViewer ? (
        <section className="card card-pad">
          <h2 className="section-title">Applications</h2>
          {project.applications.length === 0 ? (
            <EmptyState icon={Users} title="No applications yet" description="Share the project to reach more students." />
          ) : (
            <>
              <ul className="mt-2 space-y-3">
                {pending.map((application) => (
                  <li key={application.id} className="flex flex-wrap items-start gap-3 rounded-xl border border-line p-3">
                    <Avatar user={application.applicant} size={38} />
                    <div className="min-w-0 flex-1">
                      <Link to={`/u/${application.applicant.id}`} className="text-sm font-semibold text-ink">
                        {application.applicant.fullName}
                      </Link>
                      <p className="truncate text-[11px] text-slate-500">
                        {[application.applicant.department, application.applicant.university].filter(Boolean).join(' • ')}
                      </p>
                      {application.message ? (
                        <p className="mt-1 text-xs text-slate-600">{application.message}</p>
                      ) : null}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="btn-primary px-3 py-1 text-xs"
                        onClick={() => decide(application, true)}
                        disabled={busy}
                      >
                        <Check size={13} /> Accept
                      </button>
                      <button
                        type="button"
                        className="btn-ghost px-3 py-1 text-xs"
                        onClick={() => decide(application, false)}
                        disabled={busy}
                      >
                        <X size={13} /> Reject
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              {decided.length ? (
                <div className="mt-4">
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Decided</p>
                  <ul className="space-y-1.5">
                    {decided.map((application) => (
                      <li key={application.id} className="flex items-center gap-2 text-xs text-slate-600">
                        <Avatar user={application.applicant} size={24} />
                        {application.applicant.fullName}
                        <Badge tone={application.status === 'ACCEPTED' ? 'green' : 'red'}>{application.status}</Badge>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </>
          )}
        </section>
      ) : null}

      <Modal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title={`Apply to ${project.title}`}
        footer={
          <>
            <button type="button" className="btn-ghost" onClick={() => setApplyOpen(false)}>Cancel</button>
            <button type="button" className="btn-primary" onClick={apply} disabled={busy}>
              {busy ? <Spinner size={15} /> : null} Send application
            </button>
          </>
        }
      >
        <label className="block">
          <span className="field-label">Message to the project owner</span>
          <textarea
            rows={4}
            maxLength={500}
            className="field"
            value={applyMessage}
            onChange={(event) => setApplyMessage(event.target.value)}
          />
        </label>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this project?"
        description="The project, its applications and its team list will be removed."
        confirmLabel="Delete project"
        danger
        busy={busy}
        onClose={() => setDeleteOpen(false)}
        onConfirm={remove}
      />
      <ConfirmDialog
        open={Boolean(confirmMember)}
        title="Remove this member?"
        description={`${confirmMember?.user.fullName || 'This student'} will lose access to the project team.`}
        confirmLabel="Remove"
        danger
        busy={busy}
        onClose={() => setConfirmMember(null)}
        onConfirm={removeMember}
      />
    </div>
  )
}
