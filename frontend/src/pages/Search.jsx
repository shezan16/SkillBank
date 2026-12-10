import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search as SearchIcon, Users } from 'lucide-react'
import PostCard from '../components/PostCard'
import StudentCard from '../components/StudentCard'
import { Badge, EmptyState, ErrorState, PageLoader, Spinner, Tabs } from '../components/ui'
import { searchApi } from '../services/api'
import { errorMessage } from '../services/api'
import { formatDate } from '../utils/format'

export default function Search() {
  const [params, setParams] = useSearchParams()
  const initialQuery = params.get('q') || params.get('skill') || ''
  const [query, setQuery] = useState(initialQuery)
  const [university, setUniversity] = useState('')
  const [department, setDepartment] = useState('')
  const [tab, setTab] = useState('students')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const run = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      if (tab === 'students') {
        const { data } = await searchApi.students({ q: query, university, department, size: 24, page: 0 })
        setResults(data.content)
      } else if (tab === 'posts') {
        if (!query.trim()) {
          setResults([])
        } else {
          const { data } = await searchApi.posts({ q: query, size: 10, page: 0 })
          setResults(data.content)
        }
      } else if (tab === 'communities') {
        const { data } = await searchApi.communities({ q: query, size: 24, page: 0 })
        setResults(data.content)
      } else {
        const { data } = await searchApi.projects({ q: query, size: 20, page: 0 })
        setResults(data.content)
      }
    } catch (err) {
      setError(errorMessage(err))
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [tab, query, university, department])

  useEffect(() => {
    run()
  }, [run])

  const submit = (event) => {
    event.preventDefault()
    setParams(query.trim() ? { q: query.trim() } : {})
    run()
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <div>
        <h1 className="font-serif text-2xl font-bold text-ink">Search SkillBank</h1>
        <p className="text-sm text-slate-500">Find students, posts, communities and projects.</p>
      </div>

      <div className="card card-pad">
        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <SearchIcon size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Name, university, department, skill, project or community"
              className="field pl-10"
              aria-label="Search"
            />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? <Spinner size={15} /> : null} Search
          </button>
        </form>

        {tab === 'students' ? (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <input
              value={university}
              onChange={(event) => setUniversity(event.target.value)}
              placeholder="Filter by university"
              className="field py-2 text-xs"
            />
            <input
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
              placeholder="Filter by department"
              className="field py-2 text-xs"
            />
          </div>
        ) : null}

        <div className="mt-4">
          <Tabs
            active={tab}
            onChange={setTab}
            tabs={[
              { value: 'students', label: 'Students' },
              { value: 'posts', label: 'Posts' },
              { value: 'communities', label: 'Communities' },
              { value: 'projects', label: 'Projects' },
            ]}
          />
        </div>

        <div className="pt-4">
          {loading ? (
            <PageLoader label="Searching" />
          ) : error ? (
            <ErrorState message={error} onRetry={run} />
          ) : results.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No results"
              description={tab === 'posts' ? 'Enter text to search public posts.' : 'Try a different word or filter.'}
            />
          ) : tab === 'students' ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {results.map((student) => (
                <div key={student.id} className="rounded-xl border border-line p-3">
                  <StudentCard student={student} onChanged={run} />
                </div>
              ))}
            </div>
          ) : tab === 'posts' ? (
            <div className="space-y-3">
              {results.map((post) => <PostCard key={post.id} post={post} />)}
            </div>
          ) : tab === 'communities' ? (
            <ul className="divide-y divide-line">
              {results.map((community) => (
                <li key={community.id} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <Link to={`/communities/${community.id}`} className="text-sm font-semibold text-ink">
                      {community.name}
                    </Link>
                    <p className="truncate text-[11px] text-slate-500">{community.description}</p>
                  </div>
                  <span className="chip">{community.memberCount} members</span>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="divide-y divide-line">
              {results.map((project) => (
                <li key={project.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <Link to={`/projects/${project.id}`} className="text-sm font-semibold text-ink">{project.title}</Link>
                    <p className="text-[11px] text-slate-500">
                      {project.requiredSkills.join(' • ') || 'Open collaboration'} • Apply by {formatDate(project.deadline)}
                    </p>
                  </div>
                  <Badge tone={project.status === 'OPEN' ? 'green' : 'navy'}>{project.status.replace('_', ' ')}</Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
