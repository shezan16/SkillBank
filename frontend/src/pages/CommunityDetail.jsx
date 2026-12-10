import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, MessageSquare, Pencil, Send, Trash2, Users } from 'lucide-react'
import { Avatar, Badge, ConfirmDialog, EmptyState, ErrorState, Modal, PageLoader, Spinner, Tabs } from '../components/ui'
import { communityApi } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { errorMessage } from '../services/api'
import { timeAgo } from '../utils/format'

export default function CommunityDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [detail, setDetail] = useState(null)
  const [tab, setTab] = useState('discussions')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [content, setContent] = useState('')
  const [posting, setPosting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [confirmPost, setConfirmPost] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await communityApi.get(id)
      setDetail(data)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const join = async () => {
    setBusy(true)
    try {
      if (detail.community.member) await communityApi.leave(id)
      else await communityApi.join(id)
      toast.success(detail.community.member ? 'You left the community' : 'Welcome to the community')
      await load()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const publish = async (event) => {
    event.preventDefault()
    if (!content.trim()) return
    setPosting(true)
    try {
      await communityApi.post(id, content.trim())
      setContent('')
      await load()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setPosting(false)
    }
  }

  const removePost = async () => {
    if (!confirmPost) return
    setBusy(true)
    try {
      await communityApi.removePost(confirmPost.id)
      setConfirmPost(null)
      await load()
      toast.success('Discussion removed')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const removeCommunity = async () => {
    setBusy(true)
    try {
      await communityApi.remove(id)
      toast.success('Community deleted')
      navigate('/communities')
    } catch (err) {
      toast.error(errorMessage(err))
      setBusy(false)
    }
  }

  const changeRole = async (member, role) => {
    try {
      await communityApi.setRole(id, member.user.id, role)
      toast.success('Member role updated')
      load()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const removeMember = async (member) => {
    try {
      await communityApi.removeMember(id, member.user.id)
      toast.success('Member removed')
      load()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  if (loading) return <div className="card"><PageLoader label="Loading community" /></div>
  if (error) return <div className="card"><ErrorState message={error} onRetry={load} /></div>

  const { community, members, posts, canModerate } = detail
  const isOwner = community.creator.id === user.id

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <Link to="/communities" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-navy">
        <ArrowLeft size={13} /> All communities
      </Link>

      <section className="card overflow-hidden">
        <div className="relative h-32 bg-gradient-to-r from-sky/70 via-[#AFDFEE] to-[#EAF6FA] sm:h-40">
          {community.coverImage ? (
            <img src={community.coverImage} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center font-serif text-4xl font-bold text-navy/50">
              {community.name.split(' ').slice(0, 2).map((word) => word[0]).join('')}
            </span>
          )}
        </div>
        <div className="p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-serif text-2xl font-bold text-ink">{community.name}</h1>
              <p className="text-xs text-slate-500">
                {community.category || 'General'} • {community.memberCount} members • Created by {community.creator.fullName}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={community.member ? 'btn-ghost' : 'btn-primary'}
                onClick={join}
                disabled={busy}
              >
                {busy ? <Spinner size={15} /> : null}
                {community.member ? 'Leave community' : 'Join community'}
              </button>
              {isOwner ? (
                <>
                  <button type="button" className="btn-ghost" onClick={() => setEditOpen(true)}>
                    <Pencil size={14} /> Edit
                  </button>
                  <button type="button" className="btn-ghost text-red-600" onClick={() => setDeleteOpen(true)}>
                    <Trash2 size={14} /> Delete
                  </button>
                </>
              ) : null}
            </div>
          </div>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">{community.description}</p>
          {community.myRole ? <div className="mt-2"><Badge tone="sky">{community.myRole}</Badge></div> : null}
        </div>
      </section>

      <div className="card card-pad pt-1">
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { value: 'discussions', label: 'Discussions', count: posts.length },
            { value: 'members', label: 'Members', count: members.length },
          ]}
        />

        {tab === 'discussions' ? (
          <div className="pt-4">
            {community.member ? (
              <form onSubmit={publish} className="mb-4 flex items-start gap-2">
                <Avatar user={user} size={34} />
                <input
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  maxLength={2000}
                  placeholder="Start a discussion or ask a question…"
                  className="field rounded-full py-2"
                />
                <button type="submit" className="btn-primary h-10 w-10 rounded-full px-0" disabled={posting || !content.trim()} aria-label="Post discussion">
                  {posting ? <Spinner size={15} /> : <Send size={15} />}
                </button>
              </form>
            ) : (
              <p className="mb-4 rounded-lg bg-[#FBF7EC] px-3 py-2 text-xs text-slate-500">
                Join this community to start a discussion.
              </p>
            )}

            {posts.length === 0 ? (
              <EmptyState icon={MessageSquare} title="No discussions yet" description="Be the first to start a conversation." />
            ) : (
              <ul className="space-y-3">
                {posts.map((post) => {
                  const canDelete = post.mine || canModerate
                  return (
                    <li key={post.id} className="rounded-xl border border-line p-3.5">
                      <div className="flex items-start gap-2.5">
                        <Link to={`/u/${post.author.id}`}><Avatar user={post.author} size={34} /></Link>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link to={`/u/${post.author.id}`} className="text-xs font-bold text-ink">{post.author.fullName}</Link>
                            <span className="text-[10px] text-slate-400">{timeAgo(post.createdAt)}</span>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{post.content}</p>
                        </div>
                        {canDelete ? (
                          <button
                            type="button"
                            onClick={() => setConfirmPost(post)}
                            className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            aria-label="Delete discussion"
                          >
                            <Trash2 size={14} />
                          </button>
                        ) : null}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        ) : null}

        {tab === 'members' ? (
          <ul className="divide-y divide-line pt-2">
            {members.map((member) => (
              <li key={member.id} className="flex flex-wrap items-center gap-3 py-3">
                <Avatar user={member.user} size={38} />
                <div className="min-w-0 flex-1">
                  <Link to={`/u/${member.user.id}`} className="text-sm font-semibold text-ink">{member.user.fullName}</Link>
                  <p className="truncate text-[11px] text-slate-500">
                    {[member.user.department, member.user.university].filter(Boolean).join(' • ')}
                  </p>
                </div>
                <Badge tone={member.role === 'OWNER' ? 'navy' : member.role === 'MODERATOR' ? 'sky' : 'neutral'}>
                  {member.role}
                </Badge>
                {isOwner && member.role !== 'OWNER' ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      className="btn-ghost px-2 py-1 text-[11px]"
                      onClick={() => changeRole(member, member.role === 'MODERATOR' ? 'MEMBER' : 'MODERATOR')}
                    >
                      {member.role === 'MODERATOR' ? 'Make member' : 'Make moderator'}
                    </button>
                    <button type="button" className="rounded p-1 text-slate-400 hover:text-red-600" onClick={() => removeMember(member)} aria-label="Remove member">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <EditCommunityModal
        open={editOpen}
        community={community}
        onClose={() => setEditOpen(false)}
        onSaved={() => {
          setEditOpen(false)
          toast.success('Community updated')
          load()
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this community?"
        description="All discussions and memberships will be permanently removed."
        confirmLabel="Delete community"
        danger
        busy={busy}
        onClose={() => setDeleteOpen(false)}
        onConfirm={removeCommunity}
      />
      <ConfirmDialog
        open={Boolean(confirmPost)}
        title="Delete this discussion?"
        description="The discussion will be removed for everyone."
        confirmLabel="Delete"
        danger
        busy={busy}
        onClose={() => setConfirmPost(null)}
        onConfirm={removePost}
      />
    </div>
  )
}

function EditCommunityModal({ open, community, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState({
    name: community.name,
    description: community.description,
    category: community.category || '',
    coverImage: community.coverImage || '',
  })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setForm({
      name: community.name,
      description: community.description,
      category: community.category || '',
      coverImage: community.coverImage || '',
    })
  }, [community])

  const save = async () => {
    setBusy(true)
    try {
      await communityApi.update(community.id, form)
      onSaved()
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
      title="Edit community"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="button" className="btn-primary" onClick={save} disabled={busy}>
            {busy ? <Spinner size={15} /> : null} Save
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <label className="block">
          <span className="field-label">Name</span>
          <input className="field" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        </label>
        <label className="block">
          <span className="field-label">Description</span>
          <textarea rows={4} className="field" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
        </label>
        <label className="block">
          <span className="field-label">Category</span>
          <input className="field" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
        </label>
      </div>
    </Modal>
  )
}
