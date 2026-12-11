import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bookmark,
  Check,
  Globe2,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Repeat2,
  Send,
  Share2,
  ThumbsUp,
  Trash2,
  Users,
} from 'lucide-react'
import { Avatar, Badge, ConfirmDialog, EmptyState, Modal, Spinner } from './ui'
import { postApi, reportApi } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { formatDate, imageSrc, timeAgo } from '../utils/format'

const VISIBILITY = {
  PUBLIC: { label: 'Public', icon: Globe2 },
  CONNECTIONS_ONLY: { label: 'Connections only', icon: Users },
  PRIVATE: { label: 'Private', icon: Lock },
}

export default function PostCard({ post, onChanged, onRemoved }) {
  const { user } = useAuth()
  const toast = useToast()
  const [liked, setLiked] = useState(post.likedByMe)
  const [likeCount, setLikeCount] = useState(post.likeCount)
  const [likeBusy, setLikeBusy] = useState(false)
  const [saved, setSaved] = useState(post.saved)
  const [commentCount, setCommentCount] = useState(post.commentCount)
  const [showComments, setShowComments] = useState(false)
  const [comments, setComments] = useState([])
  const [loadingComments, setLoadingComments] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [sending, setSending] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [confirmComment, setConfirmComment] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const menuRef = useRef(null)
  const VisibilityIcon = VISIBILITY[post.visibility]?.icon || Globe2

  useEffect(() => {
    const handler = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const loadComments = async () => {
    setLoadingComments(true)
    try {
      const { data } = await postApi.comments(post.id)
      setComments(data)
      setCommentCount(data.length)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not load comments')
    } finally {
      setLoadingComments(false)
    }
  }

  const toggleComments = () => {
    const next = !showComments
    setShowComments(next)
    if (next && comments.length === 0) loadComments()
  }

  const like = async () => {
    // One request at a time, so a double click cannot send two toggles.
    if (likeBusy) return
    const nextLiked = !liked
    setLikeBusy(true)
    // Optimistic update: show the new state before the server answers.
    setLiked(nextLiked)
    setLikeCount((count) => Math.max(0, count + (nextLiked ? 1 : -1)))
    try {
      const { data } = await postApi.like(post.id)
      setLiked(data.liked)
      setLikeCount(data.likeCount)
    } catch (error) {
      setLiked(!nextLiked)
      setLikeCount((count) => Math.max(0, count + (nextLiked ? -1 : 1)))
      toast.error(error.response?.data?.message || 'Could not update the like')
    } finally {
      setLikeBusy(false)
    }
  }

  const toggleSave = async () => {
    try {
      if (saved) await postApi.unsave(post.id)
      else await postApi.save(post.id)
      setSaved(!saved)
      toast.success(saved ? 'Removed from saved posts' : 'Saved for later')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update saved posts')
    }
  }

  const addComment = async (event) => {
    event.preventDefault()
    if (!commentText.trim()) return
    setSending(true)
    try {
      const { data } = await postApi.addComment(post.id, { content: commentText.trim() })
      setComments((current) => [...current, data])
      setCommentCount((count) => count + 1)
      setCommentText('')
      onChanged?.()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not add the comment')
    } finally {
      setSending(false)
    }
  }

  const removeComment = async () => {
    if (!confirmComment) return
    setBusy(true)
    try {
      await postApi.removeComment(confirmComment.id)
      setComments((current) => current.filter((item) => item.id !== confirmComment.id))
      setCommentCount((count) => Math.max(0, count - 1))
      setConfirmComment(null)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not delete the comment')
    } finally {
      setBusy(false)
    }
  }

  const removePost = async () => {
    setBusy(true)
    try {
      await postApi.remove(post.id)
      toast.success('Post deleted')
      setDeleteOpen(false)
      onRemoved?.(post.id)
      onChanged?.()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not delete the post')
    } finally {
      setBusy(false)
    }
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/posts/${post.id}`)
      toast.success('Link copied')
    } catch {
      toast.error('Could not copy the link')
    }
    setMenuOpen(false)
  }

  const canDelete = post.mine || user?.role === 'ADMIN'

  return (
    <article className="card">
      <div className="flex items-start gap-3 p-4 pb-3">
        <Link to={`/u/${post.author.id}`} aria-label={post.author.fullName}>
          <Avatar user={post.author} size={44} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <Link to={`/u/${post.author.id}`} className="text-sm font-bold text-ink hover:text-navy hover:underline">
              {post.author.fullName}
            </Link>
            <VisibilityIcon size={12} className="text-slate-400" aria-label={VISIBILITY[post.visibility]?.label} />
          </div>
          <p className="truncate text-[11px] leading-snug text-slate-500">
            {[post.author.university, post.author.department, post.author.semester ? `Semester ${post.author.semester}` : null]
              .filter(Boolean)
              .join(' • ')}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400" title={formatDate(post.createdAt)}>
            {timeAgo(post.createdAt)}
            {post.updatedAt && post.updatedAt !== post.createdAt ? ' • edited' : ''}
          </p>
        </div>
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-cream"
            aria-label="Post options"
          >
            <MoreHorizontal size={18} />
          </button>
          {menuOpen ? (
            <div className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-card">
              {post.mine ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditOpen(true)
                    setMenuOpen(false)
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-cream"
                >
                  <Pencil size={14} /> Edit post
                </button>
              ) : null}
              {canDelete ? (
                <button
                  type="button"
                  onClick={() => {
                    setDeleteOpen(true)
                    setMenuOpen(false)
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                >
                  <Trash2 size={14} /> Delete post
                </button>
              ) : null}
              <button
                type="button"
                onClick={copyLink}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-cream"
              >
                <Share2 size={14} /> Copy link
              </button>
              {!post.mine ? (
                <button
                  type="button"
                  onClick={() => {
                    setReportOpen(true)
                    setMenuOpen(false)
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-cream"
                >
                  <MessageCircle size={14} /> Report post
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {post.content ? (
        <p className="whitespace-pre-wrap px-4 pb-3 text-sm leading-relaxed text-ink">{post.content}</p>
      ) : null}

      {post.images?.length ? (
        <div className={`grid gap-1 px-4 pb-3 ${post.images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {post.images.slice(0, 4).map((url) => (
            <a key={url} href={imageSrc(url)} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl">
              <img
                src={imageSrc(url)}
                alt="Post attachment"
                className={`w-full object-cover ${post.images.length > 1 ? 'h-44' : 'max-h-[420px]'}`}
                loading="lazy"
              />
            </a>
          ))}
        </div>
      ) : null}

      {post.sharedPost ? (
        <div className="mx-4 mb-3 overflow-hidden rounded-xl border border-line bg-[#FBFAF5]">
          <div className="p-3">
            <div className="flex items-center gap-2">
              <Avatar user={post.sharedPost.author} size={28} />
              <div className="min-w-0">
                <Link to={`/u/${post.sharedPost.author.id}`} className="block truncate text-xs font-semibold text-ink">
                  {post.sharedPost.author.fullName}
                </Link>
                <p className="truncate text-[10px] text-slate-500">{post.sharedPost.author.university}</p>
              </div>
              <span className="ml-auto text-[10px] text-slate-400">{timeAgo(post.sharedPost.createdAt)}</span>
            </div>
            <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
              {post.sharedPost.content}
            </p>
            {post.sharedPost.images?.length ? (
              <img
                src={imageSrc(post.sharedPost.images[0])}
                alt="Shared attachment"
                className="mt-2 max-h-56 w-full rounded-lg object-cover"
                loading="lazy"
              />
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="flex items-center justify-between border-t border-line px-4 py-2 text-[11px] text-slate-500">
        <span>{likeCount} {likeCount === 1 ? 'like' : 'likes'}</span>
        <div className="flex items-center gap-3">
          <button type="button" onClick={toggleComments} className="hover:text-navy">
            {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
          </button>
          {post.saved ? <span className="text-navy">Saved</span> : null}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1 border-t border-line px-2 py-1.5">
        <LikeButton liked={liked} busy={likeBusy} onClick={like} />
        <ActionButton icon={MessageCircle} label="Comment" onClick={toggleComments} />
        <ActionButton icon={Repeat2} label="Share" onClick={() => setShareOpen(true)} />
        <ActionButton active={saved} icon={Bookmark} label={saved ? 'Saved' : 'Save'} onClick={toggleSave} />
      </div>

      {showComments ? (
        <div className="border-t border-line bg-[#FEFDF9] p-4">
          <form onSubmit={addComment} className="mb-3 flex items-start gap-2">
            <Avatar user={user} size={32} />
            <input
              value={commentText}
              onChange={(event) => setCommentText(event.target.value)}
              placeholder="Write a comment…"
              maxLength={1000}
              className="field rounded-full py-2"
              aria-label="Write a comment"
            />
            <button
              type="submit"
              disabled={sending || !commentText.trim()}
              className="btn-primary h-10 w-10 shrink-0 rounded-full px-0"
              aria-label="Send comment"
            >
              {sending ? <Spinner size={16} /> : <Send size={16} />}
            </button>
          </form>
          {loadingComments ? (
            <div className="flex justify-center py-3">
              <Spinner />
            </div>
          ) : comments.length === 0 ? (
            <EmptyState title="No comments yet" description="Start the conversation with the first comment." />
          ) : (
            <ul className="space-y-3">
              {comments.map((comment) => (
                <CommentRow
                  key={comment.id}
                  comment={comment}
                  onDelete={() => setConfirmComment(comment)}
                  onUpdated={(updated) =>
                    setComments((current) => current.map((item) => (item.id === updated.id ? updated : item)))
                  }
                />
              ))}
            </ul>
          )}
        </div>
      ) : null}

      <EditPostModal
        open={editOpen}
        post={post}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => {
          setEditOpen(false)
          onChanged?.(updated)
        }}
      />

      <ShareModal
        open={shareOpen}
        post={post}
        onClose={() => setShareOpen(false)}
        onShared={() => {
          setShareOpen(false)
          toast.success('Post shared on your timeline')
          onChanged?.()
        }}
      />

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report this post"
        footer={<ReportFooter postId={post.id} onDone={() => setReportOpen(false)} />}
      >
        <label className="block">
          <span className="field-label">Why are you reporting this post?</span>
          <textarea id="report-reason" rows={4} maxLength={500} className="field" placeholder="Describe the problem" />
        </label>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this post?"
        description="This removes the post, its comments and its likes. This cannot be undone."
        confirmLabel="Delete"
        danger
        busy={busy}
        onClose={() => setDeleteOpen(false)}
        onConfirm={removePost}
      />
      <ConfirmDialog
        open={Boolean(confirmComment)}
        title="Delete this comment?"
        description="The comment will be removed for everyone."
        confirmLabel="Delete"
        danger
        busy={busy}
        onClose={() => setConfirmComment(null)}
        onConfirm={removeComment}
      />
    </article>
  )
}

function LikeButton({ liked, busy, onClick }) {
  const [animation, setAnimation] = useState('')
  const firstRender = useRef(true)

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    setAnimation(liked ? 'like-pop' : 'like-unpop')
    const timer = setTimeout(() => setAnimation(''), 450)
    return () => clearTimeout(timer)
  }, [liked])

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-pressed={liked}
      className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors duration-200 hover:bg-cream disabled:cursor-wait ${
        liked ? 'text-navy' : 'text-slate-600'
      }`}
    >
      <span className={`inline-flex ${animation}`}>
        <ThumbsUp size={16} fill={liked ? 'currentColor' : 'none'} />
      </span>
      {liked ? 'Liked' : 'Like'}
    </button>
  )
}

function ActionButton({ icon: Icon, label, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition hover:bg-cream ${
        active ? 'text-navy' : 'text-slate-600'
      }`}
    >
      <Icon size={16} /> {label}
    </button>
  )
}

function CommentRow({ comment, onDelete, onUpdated }) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(comment.content)
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const save = async () => {
    if (!text.trim()) return
    setBusy(true)
    try {
      const { data } = await postApi.updateComment(comment.id, { content: text.trim() })
      onUpdated(data)
      setEditing(false)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update the comment')
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="flex items-start gap-2">
      <Link to={`/u/${comment.author.id}`}>
        <Avatar user={comment.author} size={30} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="rounded-xl border border-line bg-white px-3 py-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <Link to={`/u/${comment.author.id}`} className="text-xs font-bold text-ink hover:underline">
              {comment.author.fullName}
            </Link>
            <span className="text-[10px] text-slate-400">{timeAgo(comment.createdAt)}</span>
          </div>
          {editing ? (
            <div className="mt-1.5">
              <textarea value={text} onChange={(event) => setText(event.target.value)} rows={2} className="field text-xs" />
              <div className="mt-1 flex gap-2">
                <button type="button" onClick={save} disabled={busy} className="btn-primary px-2.5 py-1 text-[11px]">
                  {busy ? <Spinner size={12} /> : <Check size={12} />} Save
                </button>
                <button type="button" onClick={() => setEditing(false)} className="btn-ghost px-2.5 py-1 text-[11px]">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">{comment.content}</p>
          )}
        </div>
        {comment.mine && !editing ? (
          <div className="mt-1 flex gap-3 pl-1">
            <button type="button" onClick={() => setEditing(true)} className="link-muted">
              Edit
            </button>
            <button type="button" onClick={onDelete} className="text-xs font-semibold text-slate-500 hover:text-red-600">
              Delete
            </button>
          </div>
        ) : null}
      </div>
    </li>
  )
}

function EditPostModal({ open, post, onClose, onSaved }) {
  const [content, setContent] = useState(post.content)
  const [visibility, setVisibility] = useState(post.visibility)
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  useEffect(() => {
    if (open) {
      setContent(post.content)
      setVisibility(post.visibility)
    }
  }, [open, post])

  const save = async () => {
    setBusy(true)
    try {
      const { data } = await postApi.update(post.id, { content: content.trim(), visibility })
      toast.success('Post updated')
      onSaved(data)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update the post')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit post"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={save} disabled={busy || !content.trim()}>
            {busy ? <Spinner size={15} /> : null} Save changes
          </button>
        </>
      }
    >
      <textarea
        rows={5}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        maxLength={3000}
        className="field"
        aria-label="Post content"
      />
      <label className="mt-3 block">
        <span className="field-label">Who can see this?</span>
        <select value={visibility} onChange={(event) => setVisibility(event.target.value)} className="field">
          <option value="PUBLIC">Public — all students</option>
          <option value="CONNECTIONS_ONLY">Connections only</option>
          <option value="PRIVATE">Private — only me</option>
        </select>
      </label>
    </Modal>
  )
}

function ShareModal({ open, post, onClose, onShared }) {
  const [content, setContent] = useState('')
  const [visibility, setVisibility] = useState('PUBLIC')
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const share = async () => {
    setBusy(true)
    try {
      await postApi.create({
        content: content.trim() || `Shared a post from ${post.author.fullName}`,
        visibility,
        sharedPostId: post.id,
      })
      setContent('')
      onShared()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not share the post')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Share this post"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={share} disabled={busy}>
            {busy ? <Spinner size={15} /> : <Repeat2 size={15} />} Share now
          </button>
        </>
      }
    >
      <textarea
        rows={3}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        placeholder="Add your thoughts (optional)"
        className="field"
        maxLength={3000}
        aria-label="Share message"
      />
      <select value={visibility} onChange={(event) => setVisibility(event.target.value)} className="field mt-3">
        <option value="PUBLIC">Public</option>
        <option value="CONNECTIONS_ONLY">Connections only</option>
        <option value="PRIVATE">Private</option>
      </select>
      <div className="mt-3 rounded-xl border border-line bg-[#FBFAF5] p-3">
        <div className="flex items-center gap-2">
          <Avatar user={post.author} size={26} />
          <span className="text-xs font-semibold text-ink">{post.author.fullName}</span>
        </div>
        <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">{post.content}</p>
      </div>
    </Modal>
  )
}

function ReportFooter({ postId, onDone }) {
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const submit = async () => {
    const reason = document.getElementById('report-reason')?.value?.trim()
    if (!reason) {
      toast.error('Write a reason for the report')
      return
    }
    setBusy(true)
    try {
      await reportApi.create({ targetType: 'POST', targetId: postId, reason })
      toast.success('Report sent to the admin team')
      onDone()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not send the report')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" className="btn-ghost" onClick={onDone}>
        Cancel
      </button>
      <button type="button" className="btn-primary" onClick={submit} disabled={busy}>
        {busy ? <Spinner size={15} /> : null} Send report
      </button>
    </>
  )
}

export function VisibilityBadge({ visibility }) {
  const map = { PUBLIC: ['Public', 'neutral'], CONNECTIONS_ONLY: ['Connections', 'sky'], PRIVATE: ['Private', 'amber'] }
  const [label, tone] = map[visibility] || ['Public', 'neutral']
  return <Badge tone={tone}>{label}</Badge>
}
