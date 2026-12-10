import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import PostCard from '../components/PostCard'
import { ErrorState, PageLoader } from '../components/ui'
import { postApi } from '../services/api'
import { errorMessage } from '../services/api'

export default function PostDetail() {
  const { id } = useParams()
  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [removed, setRemoved] = useState(false)

  useEffect(() => {
    let active = true
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const { data } = await postApi.get(id)
        if (active) setPost(data)
      } catch (err) {
        if (active) setError(errorMessage(err))
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [id])

  return (
    <div className="mx-auto w-full max-w-2xl space-y-3">
      <Link to="/" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-navy">
        <ArrowLeft size={13} /> Back to feed
      </Link>
      {loading ? (
        <div className="card"><PageLoader label="Loading post" /></div>
      ) : error ? (
        <div className="card"><ErrorState message={error} /></div>
      ) : removed || !post ? (
        <div className="card p-6 text-center text-sm text-slate-500">This post was deleted.</div>
      ) : (
        <PostCard post={post} onChanged={(updated) => updated && setPost(updated)} onRemoved={() => setRemoved(true)} />
      )}
    </div>
  )
}
