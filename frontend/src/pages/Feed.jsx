import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Newspaper } from 'lucide-react'
import PostComposer from '../components/PostComposer'
import PostCard from '../components/PostCard'
import ProfileSidebar from '../components/ProfileSidebar'
import RightSidebar from '../components/RightSidebar'
import { EmptyState, ErrorState, LoadMore, PageLoader } from '../components/ui'
import { postApi } from '../services/api'
import { errorMessage } from '../services/api'

export default function Feed() {
  const [posts, setPosts] = useState([])
  const [page, setPage] = useState(0)
  const [last, setLast] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async (nextPage = 0, append = false) => {
    if (append) setLoadingMore(true)
    else setLoading(true)
    setError('')
    try {
      const { data } = await postApi.feed(nextPage, 8)
      setPosts((current) => (append ? [...current, ...data.content] : data.content))
      setPage(data.page)
      setLast(data.last)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [])

  useEffect(() => {
    load(0, false)
  }, [load])

  const onCreated = () => load(0, false)

  const onChanged = (updated) => {
    if (updated) {
      setPosts((current) => current.map((post) => (post.id === updated.id ? updated : post)))
    }
  }

  const onRemoved = (id) => setPosts((current) => current.filter((post) => post.id !== id))

  return (
    <div className="flex gap-4">
      <ProfileSidebar />

      <section className="min-w-0 flex-1 space-y-4">
        <PostComposer onPosted={onCreated} />

        {loading ? (
          <div className="card">
            <PageLoader label="Loading your feed" />
          </div>
        ) : error ? (
          <div className="card">
            <ErrorState message={error} onRetry={() => load(0, false)} />
          </div>
        ) : posts.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={Newspaper}
              title="Your feed is empty"
              description="Connect with classmates, follow students and publish your first post."
              action={<Link to="/network" className="btn-primary">Find students</Link>}
            />
          </div>
        ) : (
          <>
            {posts.map((post) => (
              <PostCard key={post.id} post={post} onChanged={onChanged} onRemoved={onRemoved} />
            ))}
            {!last ? (
              <LoadMore onClick={() => load(page + 1, true)} loading={loadingMore} label="Load older posts" />
            ) : null}
          </>
        )}
      </section>

      <RightSidebar />
    </div>
  )
}
