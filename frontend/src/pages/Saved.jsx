import { useEffect, useState } from 'react'
import { Bookmark } from 'lucide-react'
import PostCard from '../components/PostCard'
import { EmptyState, ErrorState, LoadMore, PageLoader } from '../components/ui'
import { postApi } from '../services/api'
import { errorMessage } from '../services/api'

export default function Saved() {
  const [posts, setPosts] = useState([])
  const [page, setPage] = useState(0)
  const [last, setLast] = useState(true)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')

  const load = async (nextPage = 0, append = false) => {
    if (append) setLoadingMore(true)
    else setLoading(true)
    setError('')
    try {
      const { data } = await postApi.saved(nextPage, 8)
      setPosts((current) => (append ? [...current, ...data.content] : data.content))
      setPage(data.page)
      setLast(data.last)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }

  useEffect(() => {
    load(0)
  }, [])

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <div>
        <h1 className="font-serif text-2xl font-bold text-ink">Saved posts</h1>
        <p className="text-sm text-slate-500">Posts you saved for later.</p>
      </div>

      {loading ? (
        <div className="card"><PageLoader label="Loading saved posts" /></div>
      ) : error ? (
        <div className="card"><ErrorState message={error} onRetry={() => load(0)} /></div>
      ) : posts.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Bookmark}
            title="No saved posts"
            description="Choose Save on a post to keep it here."
          />
        </div>
      ) : (
        <>
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onChanged={() => {}}
              onRemoved={(id) => setPosts((current) => current.filter((item) => item.id !== id))}
            />
          ))}
          {!last ? <LoadMore onClick={() => load(page + 1, true)} loading={loadingMore} /> : null}
        </>
      )}
    </div>
  )
}
