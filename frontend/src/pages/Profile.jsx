import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Briefcase,
  CalendarDays,
  Github,
  Globe2,
  GraduationCap,
  Linkedin,
  Mail,
  MessageSquare,
  Pencil,
  Plus,
  UserPlus,
  UserRoundCheck,
  UserRoundX,
} from 'lucide-react'
import PostCard from '../components/PostCard'
import { Avatar, Badge, ConfirmDialog, EmptyState, ErrorState, LoadMore, PageLoader, resolveMediaUrl, Spinner } from '../components/ui'
import { messageApi, networkApi, postApi, profileApi } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { errorMessage } from '../services/api'
import { formatDate } from '../utils/format'

export default function Profile() {
  const { id } = useParams()
  const { user: me } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [page, setPage] = useState(0)
  const [last, setLast] = useState(false)
  const [loading, setLoading] = useState(true)
  const [postsLoading, setPostsLoading] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [removeOpen, setRemoveOpen] = useState(false)

  const isMe = me?.id === Number(id)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [profileRes, postsRes] = await Promise.all([profileApi.get(id), postApi.byUser(id, 0, 8)])
      setProfile(profileRes.data)
      setPosts((postsRes.data.content || []).filter(Boolean))
      setPage(0)
      setLast(postsRes.data.last)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const loadMore = async () => {
    setPostsLoading(true)
    try {
      const { data } = await postApi.byUser(id, page + 1, 8)
      setPosts((current) => [...current, ...(data.content || []).filter(Boolean)])
      setPage(data.page)
      setLast(data.last)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setPostsLoading(false)
    }
  }

  const connect = async () => {
    if (busy || profile?.connectionPending) return
    setBusy(true)
    setProfile((current) => ({ ...current, connectionPending: true }))
    try {
      await networkApi.request(Number(id))
      toast.success('Connection request sent')
    } catch (err) {
      setProfile((current) => ({ ...current, connectionPending: false }))
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const removeConnection = async () => {
    setBusy(true)
    try {
      const overview = await networkApi.overview()
      const connection = overview.data.connections.find((item) => item.user.id === Number(id))
      if (connection) await networkApi.remove(connection.id)
      setProfile((current) => ({
        ...current,
        connected: false,
        connectionCount: Math.max(0, (current.connectionCount || 0) - 1),
      }))
      setRemoveOpen(false)
      toast.success('Connection removed')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const toggleFollow = async () => {
    if (busy || !profile) return
    const prevFollowing = Boolean(profile.following)
    const nextFollowing = !prevFollowing
    setBusy(true)

    // Optimistic UI: সাথে সাথে following ও followerCount আপডেট
    setProfile((current) => ({
      ...current,
      following: nextFollowing,
      followerCount: Math.max(0, (current.followerCount || 0) + (nextFollowing ? 1 : -1)),
    }))

    try {
      if (prevFollowing) await networkApi.unfollow(Number(id))
      else await networkApi.follow(Number(id))
    } catch (err) {
      // ব্যর্থ হলে আগের অবস্থায় ফিরিয়ে আনা
      setProfile((current) => ({
        ...current,
        following: prevFollowing,
        followerCount: Math.max(0, (current.followerCount || 0) + (prevFollowing ? 1 : -1)),
      }))
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const message = async () => {
    if (busy) return
    setBusy(true)
    try {
      const { data } = await messageApi.start(Number(id))
      navigate(`/messages/${data.id}`)
    } catch (err) {
      toast.error(errorMessage(err))
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="card">
        <PageLoader label="Loading profile" />
      </div>
    )
  }
  if (error) {
    return (
      <div className="card">
        <ErrorState message={error} onRetry={load} />
      </div>
    )
  }

  const resolvedCover = resolveMediaUrl(profile.coverImage)

  return (
    <div className="mx-auto w-full max-w-[900px] space-y-4">
      <section className="overflow-hidden card">
        <div className="relative h-[140px] bg-gradient-to-r from-[#BFE3F1] via-[#8ED0E8] to-[#D9EEF6] sm:h-[180px]">
          {resolvedCover ? (
            <img src={resolvedCover} alt="Cover" className="object-cover w-full h-full" />
          ) : null}
        </div>
        <div className="relative px-4 pb-5 sm:px-6">
          <div className="flex flex-wrap items-end gap-3 -mt-10 sm:-mt-12">
            <Avatar user={profile} size={92} ring className="!ring-4" />
            <div className="flex flex-wrap gap-2 pb-1 sm:ml-auto">
              {isMe ? (
                <>
                  <Link to="/profile/edit" className="btn-ghost">
                    <Pencil size={15} /> Edit profile
                  </Link>
                  <Link to="/profile/edit" className="btn-primary">
                    <Plus size={15} /> Add skills
                  </Link>
                </>
              ) : (
                <>
                  {profile.connected ? (
                    <button type="button" className="btn-ghost" onClick={() => setRemoveOpen(true)}>
                      <UserRoundCheck size={15} /> Connected
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={connect}
                      disabled={busy || profile.connectionPending}
                    >
                      {busy ? <Spinner size={15} /> : <UserPlus size={15} />}
                      {profile.connectionPending ? 'Request pending' : 'Connect'}
                    </button>
                  )}
                  <button type="button" className="btn-ghost" onClick={message} disabled={busy}>
                    <MessageSquare size={15} /> Message
                  </button>
                  <button type="button" className="btn-ghost" onClick={toggleFollow} disabled={busy}>
                    {profile.following ? 'Following' : 'Follow'}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="mt-3">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-xl font-bold text-ink sm:text-2xl">{profile.fullName}</h1>
              {profile.self && profile.status !== 'VERIFIED' ? (
                <Badge tone="amber">{profile.status}</Badge>
              ) : null}
            </div>
            <p className="text-sm text-slate-600">
              {[profile.department, profile.university].filter(Boolean).join(' • ')}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {profile.semester ? `Semester ${profile.semester} • ` : ''}
              {profile.connectionCount} connections
              {profile.studentId ? ` • ID ${profile.studentId}` : ''}
            </p>
            <div className="flex flex-wrap gap-3 mt-2 text-xs">
              {profile.githubUrl ? (
                <a href={profile.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-navy">
                  <Github size={13} /> GitHub
                </a>
              ) : null}
              {profile.linkedinUrl ? (
                <a href={profile.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-navy">
                  <Linkedin size={13} /> LinkedIn
                </a>
              ) : null}
              {profile.portfolioUrl ? (
                <a href={profile.portfolioUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-navy">
                  <Globe2 size={13} /> Portfolio
                </a>
              ) : null}
              {profile.self && profile.email ? (
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Mail size={13} /> {profile.email}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          <section className="card card-pad">
            <h2 className="section-title">About</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {profile.bio || 'This student has not added a bio yet.'}
            </p>
          </section>

          {profile.interests ? (
            <section className="card card-pad">
              <h2 className="section-title">Interests</h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {profile.interests
                  .split(',')
                  .map((interest) => interest.trim())
                  .filter(Boolean)
                  .map((interest) => (
                    <span key={interest} className="chip">{interest}</span>
                  ))}
              </div>
            </section>
          ) : null}

          {profile.achievements ? (
            <section className="card card-pad">
              <h2 className="section-title">Achievements</h2>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-slate-600">{profile.achievements}</p>
            </section>
          ) : null}

          <section className="card card-pad">
            <div className="flex items-center justify-between mb-3">
              <h2 className="section-title">Skills</h2>
              {isMe ? (
                <Link to="/profile/edit" className="link-muted">Manage skills</Link>
              ) : null}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Can teach</p>
                <div className="flex flex-wrap gap-1.5">
                  {profile.teachSkills.length ? (
                    profile.teachSkills.map((skill) => (
                      <span key={skill.id} className="chip bg-[#E8F2FA] text-navy">{skill.name}</span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">No teaching skills yet.</span>
                  )}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Wants to learn</p>
                <div className="flex flex-wrap gap-1.5">
                  {profile.learnSkills.length ? (
                    profile.learnSkills.map((skill) => (
                      <span key={skill.id} className="chip">{skill.name}</span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">No learning goals yet.</span>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="card card-pad">
            <h2 className="section-title">Education</h2>
            <div className="flex gap-3 mt-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F3EEDF] text-navy">
                <GraduationCap size={18} />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">{profile.university}</p>
                <p className="text-xs text-slate-600">
                  {profile.department} • Semester {profile.semester}
                </p>
                <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                  <CalendarDays size={12} /> Joined {formatDate(profile.joinedAt)}
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-ink">Posts</h2>
              <span className="text-xs text-slate-500">
                {profile.postCount} {profile.postCount === 1 ? 'post' : 'posts'}
              </span>
            </div>
            {posts.length === 0 ? (
              <div className="card">
                <EmptyState icon={Briefcase} title="No posts yet" description={`${profile.fullName.split(' ')[0]} has not shared anything.`} />
              </div>
            ) : (
              <>
                {posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onChanged={(updated) =>
                      setPosts((current) =>
                        updated ? current.map((item) => (item.id === updated.id ? updated : item)) : current,
                      )
                    }
                    onRemoved={(postId) => setPosts((current) => current.filter((item) => item.id !== postId))}
                  />
                ))}
                {!last ? <LoadMore onClick={loadMore} loading={postsLoading} /> : null}
              </>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <section className="card card-pad">
            <h2 className="section-title">Network</h2>
            <div className="flex items-center justify-between mt-2 text-sm">
              <span className="text-slate-500">Connections</span>
              <span className="font-bold text-ink">{profile.connectionCount}</span>
            </div>
            <div className="flex items-center justify-between mt-1 text-sm">
              <span className="text-slate-500">Followers</span>
              <span className="font-bold text-ink">{profile.followerCount}</span>
            </div>
            {!isMe && profile.connected ? (
              <button type="button" className="w-full mt-3 text-xs btn-ghost" onClick={() => setRemoveOpen(true)}>
                <UserRoundX size={14} /> Remove connection
              </button>
            ) : null}
          </section>

          {profile.self ? (
            <section className="card card-pad">
              <h2 className="section-title">Profile checklist</h2>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                <Check done={Boolean(profile.profilePicture)} text="Profile photo" />
                <Check done={Boolean(profile.bio)} text="Bio" />
                <Check done={profile.teachSkills.length > 0} text="Teaching skills" />
                <Check done={profile.learnSkills.length > 0} text="Learning goals" />
                <Check done={Boolean(profile.portfolioUrl || profile.githubUrl)} text="Portfolio link" />
              </ul>
              <Link to="/profile/edit" className="btn-soft mt-3 w-full py-1.5 text-xs">Complete profile</Link>
            </section>
          ) : (
            <section className="card card-pad">
              <h2 className="section-title">Student status</h2>
              <p className="flex items-center gap-2 mt-2 text-xs text-slate-600">
                <GraduationCap size={14} className="text-navy" />
                {profile.status === 'VERIFIED' ? 'Verified university student' : 'Verification in progress'}
              </p>
            </section>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={removeOpen}
        title="Remove this connection?"
        description={`You will no longer be connected with ${profile.fullName}.`}
        confirmLabel="Remove"
        danger
        busy={busy}
        onClose={() => setRemoveOpen(false)}
        onConfirm={removeConnection}
      />
    </div>
  )
}

function Check({ done, text }) {
  return (
    <li className="flex items-center gap-2">
      <span
        className={`grid h-4 w-4 place-items-center rounded-full text-[10px] font-bold ${
          done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'
        }`}
      >
        ✓
      </span>
      {text}
    </li>
  )
}