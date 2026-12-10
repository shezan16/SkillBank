import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, MessageSquare, Send } from 'lucide-react'
import { Avatar, EmptyState, PageLoader, Spinner } from '../components/ui'
import { messageApi } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { errorMessage } from '../services/api'
import { formatTime, timeAgo } from '../utils/format'

export default function Messages() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [conversations, setConversations] = useState([])
  const [view, setView] = useState(null)
  const [loading, setLoading] = useState(true)
  const [threadLoading, setThreadLoading] = useState(false)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef(null)

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await messageApi.conversations()
      setConversations(data)
      return data
    } catch (error) {
      toast.error(errorMessage(error))
      return []
    }
  }, [toast])

  useEffect(() => {
    let active = true
    ;(async () => {
      const list = await loadConversations()
      if (active) {
        setLoading(false)
        if (!id && list.length > 0 && window.innerWidth >= 768) {
          navigate(`/messages/${list[0].id}`, { replace: true })
        }
      }
    })()
    return () => {
      active = false
    }
  }, [loadConversations, id, navigate])

  const loadThread = useCallback(
    async (conversationId, quiet = false) => {
      if (!quiet) setThreadLoading(true)
      try {
        const { data } = await messageApi.view(conversationId)
        setView(data)
        if (!quiet) await loadConversations()
      } catch (error) {
        if (!quiet) toast.error(errorMessage(error))
      } finally {
        if (!quiet) setThreadLoading(false)
      }
    },
    [loadConversations, toast],
  )

  useEffect(() => {
    if (!id) {
      setView(null)
      return undefined
    }
    loadThread(id)
    const timer = window.setInterval(() => loadThread(id, true), 12000)
    return () => window.clearInterval(timer)
  }, [id, loadThread])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [view?.messages?.length])

  const send = async (event) => {
    event.preventDefault()
    if (!text.trim() || !id) return
    setSending(true)
    try {
      const { data } = await messageApi.send(id, text.trim())
      setView((current) => ({ ...current, messages: [...(current?.messages || []), data] }))
      setText('')
      loadConversations()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSending(false)
    }
  }

  if (loading) return <div className="card"><PageLoader label="Loading messages" /></div>

  return (
    <div className="mx-auto flex h-[calc(100vh-140px)] min-h-[520px] w-full max-w-5xl overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <aside className={`w-full shrink-0 border-r border-line md:w-[300px] ${id ? 'hidden md:block' : 'block'}`}>
        <div className="border-b border-line px-4 py-3">
          <h1 className="font-serif text-lg font-bold text-ink">Messages</h1>
          <p className="text-[11px] text-slate-500">
            {conversations.length} {conversations.length === 1 ? 'conversation' : 'conversations'}
          </p>
        </div>
        {conversations.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No conversations"
            description="Open a student profile and choose Message to start a conversation."
          />
        ) : (
          <ul className="max-h-full overflow-y-auto">
            {conversations.map((conversation) => (
              <li key={conversation.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/messages/${conversation.id}`)}
                  className={`flex w-full items-start gap-2.5 border-b border-line/70 px-3 py-3 text-left transition hover:bg-cream ${
                    Number(id) === conversation.id ? 'bg-[#FBF7EC]' : ''
                  }`}
                >
                  <Avatar user={conversation.otherUser} size={38} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-ink">{conversation.otherUser.fullName}</p>
                      <span className="shrink-0 text-[10px] text-slate-400">
                        {conversation.lastMessageAt ? timeAgo(conversation.lastMessageAt) : ''}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-slate-500">{conversation.lastMessage || 'No messages yet'}</p>
                  </div>
                  {conversation.unreadCount > 0 ? (
                    <span className="mt-1 grid h-5 min-w-5 place-items-center rounded-full bg-navy px-1 text-[10px] font-bold text-white">
                      {conversation.unreadCount}
                    </span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>

      <section className={`flex min-w-0 flex-1 flex-col ${id ? 'flex' : 'hidden md:flex'}`}>
        {!id ? (
          <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-slate-500">
            Select a conversation to read and reply.
          </div>
        ) : threadLoading ? (
          <PageLoader label="Opening conversation" />
        ) : view ? (
          <>
            <header className="flex items-center gap-3 border-b border-line px-4 py-3">
              <button type="button" className="rounded p-1 text-slate-500 md:hidden" onClick={() => navigate('/messages')} aria-label="Back">
                <ArrowLeft size={18} />
              </button>
              <Avatar user={view.conversation.otherUser} size={38} />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink">{view.conversation.otherUser.fullName}</p>
                <p className="truncate text-[11px] text-slate-500">
                  {[view.conversation.otherUser.department, view.conversation.otherUser.university].filter(Boolean).join(' • ')}
                </p>
              </div>
            </header>

            <div className="flex-1 space-y-2 overflow-y-auto bg-[#FEFCF7] px-4 py-4">
              {view.messages.length === 0 ? (
                <p className="mt-10 text-center text-xs text-slate-500">
                  Say hello to {view.conversation.otherUser.fullName.split(' ')[0]}.
                </p>
              ) : (
                view.messages.map((message) => (
                  <div key={message.id} className={`flex ${message.mine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${
                        message.mine
                          ? 'rounded-br-md bg-navy text-white'
                          : 'rounded-bl-md border border-line bg-white text-ink'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{message.content}</p>
                      <p className={`mt-1 text-right text-[9px] ${message.mine ? 'text-white/60' : 'text-slate-400'}`}>
                        {formatTime(message.createdAt)}
                        {message.mine ? (message.readAt ? ' • Read' : ' • Sent') : ''}
                      </p>
                    </div>
                  </div>
                ))
              )}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={send} className="flex items-end gap-2 border-t border-line p-3">
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    send(event)
                  }
                }}
                rows={1}
                maxLength={2000}
                placeholder={`Message ${view.conversation.otherUser.fullName.split(' ')[0]}…`}
                className="field max-h-28 min-h-[42px] resize-none py-2.5"
                aria-label="Message text"
              />
              <button type="submit" className="btn-primary h-[42px] w-[42px] shrink-0 px-0" disabled={sending || !text.trim()} aria-label="Send message">
                {sending ? <Spinner size={16} /> : <Send size={16} />}
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-sm text-slate-500">Conversation not available.</div>
        )}
      </section>
    </div>
  )
}
