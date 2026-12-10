import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, Users } from 'lucide-react'
import { EmptyState, ErrorState, Modal, PageLoader, Spinner, Tabs } from '../components/ui'
import { communityApi, uploadApi } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { errorMessage } from '../services/api'

export default function Communities() {
  const { user } = useAuth()
  const toast = useToast()
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [communities, setCommunities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query), 300)
    return () => window.clearTimeout(timer)
  }, [query])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await communityApi.list({ q: debounced, mine: tab === 'mine', size: 24, page: 0 })
      setCommunities(data.content)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [debounced, tab])

  useEffect(() => {
    load()
  }, [load])

  const toggle = async (community) => {
    setBusyId(community.id)
    try {
      if (community.member) await communityApi.leave(community.id)
      else await communityApi.join(community.id)
      toast.success(community.member ? `Left ${community.name}` : `Joined ${community.name}`)
      await load()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink">Student Communities</h1>
          <p className="text-sm text-slate-500">Join study groups, share resources and discuss your field.</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
          <Plus size={15} /> Create community
        </button>
      </div>

      <div className="card card-pad">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search communities"
              className="field pl-9"
              aria-label="Search communities"
            />
          </div>
          <Tabs
            active={tab}
            onChange={setTab}
            tabs={[
              { value: 'all', label: 'All communities' },
              { value: 'mine', label: 'My communities' },
            ]}
          />
        </div>

        <div className="mt-4">
          {loading ? (
            <PageLoader label="Loading communities" />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : communities.length === 0 ? (
            <EmptyState
              icon={Users}
              title={tab === 'mine' ? 'You have not joined a community' : 'No communities found'}
              description={tab === 'mine' ? 'Explore communities and join one that fits your interests.' : 'Create the first community for your topic.'}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {communities.map((community) => (
                <div key={community.id} className="flex flex-col overflow-hidden rounded-xl border border-line">
                  <Link to={`/communities/${community.id}`} className="block h-20 bg-gradient-to-br from-sky/70 via-[#B7E2F0] to-[#EAF6FA] hover:no-underline">
                    {community.coverImage ? (
                      <img src={community.coverImage} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full items-center justify-center font-serif text-xl font-bold text-navy/70">
                        {community.name.split(' ').slice(0, 2).map((word) => word[0]).join('')}
                      </span>
                    )}
                  </Link>
                  <div className="flex flex-1 flex-col p-3">
                    <Link to={`/communities/${community.id}`} className="text-sm font-bold text-ink hover:text-navy hover:underline">
                      {community.name}
                    </Link>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      {community.category || 'General'} • {community.memberCount} {community.memberCount === 1 ? 'member' : 'members'}
                    </p>
                    <p className="mt-1 line-clamp-2 flex-1 text-[11px] leading-relaxed text-slate-600">{community.description}</p>
                    <div className="mt-2 flex gap-2">
                      {community.myRole === 'OWNER' ? (
                        <span className="btn flex-1 cursor-default border border-line bg-white px-2 py-1 text-[11px] text-slate-500">
                          Owner
                        </span>
                      ) : (
                        <button
                          type="button"
                          className={`btn flex-1 px-2 py-1 text-[11px] ${
                            community.member ? 'border border-line bg-white text-slate-600' : 'bg-navy text-white hover:bg-deep'
                          }`}
                          onClick={() => toggle(community)}
                          disabled={busyId === community.id}
                        >
                          {busyId === community.id ? <Spinner size={12} /> : null}
                          {community.member ? 'Leave' : 'Join'}
                        </button>
                      )}
                      <Link to={`/communities/${community.id}`} className="btn-ghost flex-1 px-2 py-1 text-[11px]">
                        Open
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <CreateCommunityModal
        open={createOpen}
        canCreate={user?.status === 'VERIFIED'}
        onClose={() => setCreateOpen(false)}
        onCreated={() => {
          setCreateOpen(false)
          toast.success('Community created')
          load()
        }}
      />
    </div>
  )
}

function CreateCommunityModal({ open, onClose, onCreated, canCreate }) {
  const toast = useToast()
  const [form, setForm] = useState({ name: '', description: '', category: '', coverImage: '' })
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)

  const upload = async (file) => {
    if (!file) return
    setUploading(true)
    try {
      const { data } = await uploadApi.image(file)
      setForm((current) => ({ ...current, coverImage: data.url }))
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setUploading(false)
    }
  }

  const submit = async () => {
    setBusy(true)
    try {
      await communityApi.create({
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category.trim() || undefined,
        coverImage: form.coverImage || undefined,
      })
      setForm({ name: '', description: '', category: '', coverImage: '' })
      onCreated()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create a community"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="btn-primary"
            onClick={submit}
            disabled={busy || !canCreate || form.name.trim().length < 3 || form.description.trim().length < 10}
          >
            {busy ? <Spinner size={15} /> : null} Create
          </button>
        </>
      }
    >
      {!canCreate ? (
        <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
          Your account must be verified before you can create a community.
        </p>
      ) : null}
      <div className="space-y-3">
        <label className="block">
          <span className="field-label">Name</span>
          <input
            className="field"
            maxLength={120}
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            placeholder="Java Developers"
          />
        </label>
        <label className="block">
          <span className="field-label">Description</span>
          <textarea
            className="field"
            rows={3}
            maxLength={1000}
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
            placeholder="What does this community discuss?"
          />
        </label>
        <label className="block">
          <span className="field-label">Category</span>
          <input
            className="field"
            maxLength={80}
            value={form.category}
            onChange={(event) => setForm({ ...form, category: event.target.value })}
            placeholder="Programming"
          />
        </label>
        <label className="block">
          <span className="field-label">Cover image (optional)</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(event) => upload(event.target.files?.[0])}
            className="block w-full text-xs text-slate-500"
          />
          {uploading ? <span className="mt-1 block text-xs text-slate-500">Uploading…</span> : null}
        </label>
      </div>
    </Modal>
  )
}
