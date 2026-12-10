import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, FolderKanban, Plus, Search, Users } from 'lucide-react'
import { Badge, EmptyState, ErrorState, Modal, PageLoader, Spinner, Tabs } from '../components/ui'
import { projectApi } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { errorMessage } from '../services/api'
import { formatDate } from '../utils/format'

const STATUSES = ['OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']

export default function Projects() {
  const { user } = useAuth()
  const toast = useToast()
  const [tab, setTab] = useState('all')
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [createOpen, setCreateOpen] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query), 300)
    return () => window.clearTimeout(timer)
  }, [query])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response =
        tab === 'mine'
          ? await projectApi.mine({ page: 0, size: 30 })
          : await projectApi.list({ q: debounced, status, page: 0, size: 30 })
      setProjects(response.data.content)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [tab, debounced, status])

  useEffect(() => {
    load()
  }, [load])

  const apply = async (project) => {
    try {
      await projectApi.apply(project.id, 'I would like to join this project.')
      toast.success('Application sent')
      load()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink">Project Collaboration</h1>
          <p className="text-sm text-slate-500">Join student teams or publish your own project opportunity.</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
          <Plus size={15} /> Publish a project
        </button>
      </div>

      <div className="card card-pad">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search projects and skills"
              className="field pl-9"
              aria-label="Search projects"
            />
          </div>
          <select
            className="field w-full lg:w-44"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>{value.replace('_', ' ')}</option>
            ))}
          </select>
          <Tabs
            active={tab}
            onChange={setTab}
            tabs={[
              { value: 'all', label: 'All projects' },
              { value: 'mine', label: 'My projects' },
            ]}
          />
        </div>

        <div className="mt-4">
          {loading ? (
            <PageLoader label="Loading projects" />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : projects.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No projects found"
              description="Publish a project opportunity or change the filters."
            />
          ) : (
            <ul className="space-y-3">
              {projects.map((project) => (
                <li key={project.id} className="rounded-xl border border-line p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <Link to={`/projects/${project.id}`} className="text-base font-bold text-ink hover:text-navy">
                      {project.title}
                    </Link>
                    <Badge tone={project.status === 'OPEN' ? 'green' : project.status === 'CANCELLED' ? 'red' : 'navy'}>
                      {project.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600">{project.description}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {project.requiredSkills.map((skill) => (
                      <span key={skill} className="chip">{skill}</span>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Users size={12} /> {project.memberCount}/{project.teamSize} members
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={12} /> Apply by {formatDate(project.deadline)}
                    </span>
                    <span>By {project.owner.fullName}</span>
                    <div className="ml-auto flex gap-2">
                      <Link to={`/projects/${project.id}`} className="btn-ghost px-3 py-1 text-xs">
                        Details
                      </Link>
                      {project.status === 'OPEN' && !project.ownerViewer && !project.memberViewer && !project.myApplicationStatus ? (
                        <button type="button" className="btn-primary px-3 py-1 text-xs" onClick={() => apply(project)}>
                          Apply
                        </button>
                      ) : null}
                      {project.myApplicationStatus ? (
                        <span className="chip">{project.myApplicationStatus}</span>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <CreateProjectModal
        open={createOpen}
        canCreate={user?.status === 'VERIFIED'}
        userSkills={[...(user?.teachSkills || []), ...(user?.learnSkills || [])]}
        onClose={() => setCreateOpen(false)}
        onCreated={() => {
          setCreateOpen(false)
          toast.success('Project published')
          load()
        }}
      />
    </div>
  )
}

function CreateProjectModal({ open, onClose, onCreated, canCreate, userSkills }) {
  const toast = useToast()
  const [form, setForm] = useState({ title: '', description: '', teamSize: 3, deadline: '', skills: '' })
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setBusy(true)
    try {
      await projectApi.create({
        title: form.title.trim(),
        description: form.description.trim(),
        teamSize: Number(form.teamSize),
        deadline: form.deadline,
        requiredSkills: form.skills.split(',').map((skill) => skill.trim()).filter(Boolean),
      })
      setForm({ title: '', description: '', teamSize: 3, deadline: '', skills: '' })
      onCreated()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  const minDeadline = new Date(Date.now() + 86400000).toISOString().slice(0, 10)

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Publish a project"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="button" className="btn-primary" onClick={submit} disabled={busy || !canCreate}>
            {busy ? <Spinner size={15} /> : null} Publish
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <label className="block">
          <span className="field-label">Project title</span>
          <input className="field" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="HealthTrack App" />
        </label>
        <label className="block">
          <span className="field-label">Description</span>
          <textarea
            rows={4}
            className="field"
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
            placeholder="Describe the project, the roles you need and the expected commitment."
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="field-label">Team size</span>
            <input
              type="number"
              min={2}
              max={50}
              className="field"
              value={form.teamSize}
              onChange={(event) => setForm({ ...form, teamSize: event.target.value })}
            />
          </label>
          <label className="block">
            <span className="field-label">Application deadline</span>
            <input
              type="date"
              min={minDeadline}
              className="field"
              value={form.deadline}
              onChange={(event) => setForm({ ...form, deadline: event.target.value })}
            />
          </label>
        </div>
        <label className="block">
          <span className="field-label">Required skills (comma separated)</span>
          <input
            className="field"
            value={form.skills}
            onChange={(event) => setForm({ ...form, skills: event.target.value })}
            placeholder="Java, React, UI/UX Design"
            list="my-project-skills"
          />
          <datalist id="my-project-skills">
            {userSkills.map((skill) => <option key={skill.id} value={skill.name} />)}
          </datalist>
        </label>
        {!canCreate ? <p className="text-xs text-amber-700">Your account must be verified first.</p> : null}
      </div>
    </Modal>
  )
}
