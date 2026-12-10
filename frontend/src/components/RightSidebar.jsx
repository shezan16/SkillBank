import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronRight } from 'lucide-react'
import { Avatar, Spinner } from './ui'
import StudentCard from './StudentCard'
import { communityApi, exchangeApi, networkApi, projectApi } from '../services/api'
import { useToast } from '../context/ToastContext'

export default function RightSidebar({ refreshKey = 0 }) {
  const toast = useToast()
  const [data, setData] = useState({ suggestions: [], communities: [], skills: [], projects: [] })
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    const [network, communities, exchanges, projects] = await Promise.allSettled([
      networkApi.overview(),
      communityApi.list({ size: 4, page: 0 }),
      exchangeApi.overview(),
      projectApi.list({ size: 3, page: 0, status: 'OPEN' }),
    ])
    setData({
      suggestions: network.status === 'fulfilled' ? network.value.data.suggestions || [] : [],
      communities: communities.status === 'fulfilled' ? communities.value.data.content || [] : [],
      skills: exchanges.status === 'fulfilled' ? exchanges.value.data.popularSkills || [] : [],
      projects: projects.status === 'fulfilled' ? projects.value.data.content || [] : [],
    })
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [refreshKey])

  const join = async (community) => {
    try {
      if (community.member) await communityApi.leave(community.id)
      else await communityApi.join(community.id)
      toast.success(community.member ? `Left ${community.name}` : `Joined ${community.name}`)
      load()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update membership')
    }
  }

  if (loading) {
    return (
      <aside className="hidden w-[300px] shrink-0 lg:block">
        <div className="card card-pad flex justify-center py-10">
          <Spinner />
        </div>
      </aside>
    )
  }

  return (
    <aside className="hidden w-[300px] shrink-0 space-y-4 lg:block">
      <section className="card card-pad">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="section-title">Suggested Students</h2>
          <span className="text-[10px] text-slate-400">Based on your field</span>
        </div>
        {data.suggestions.length === 0 ? (
          <p className="py-3 text-xs text-slate-500">No suggestions right now. Add skills to get better matches.</p>
        ) : (
          <ul className="divide-y divide-line/70">
            {data.suggestions.slice(0, 3).map((student) => (
              <li key={student.id}>
                <StudentCard student={student} compact />
              </li>
            ))}
          </ul>
        )}
        <Link to="/network" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-navy">
          See all suggestions <ArrowRight size={12} />
        </Link>
      </section>

      <section className="card card-pad">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="section-title">Trending Communities</h2>
          <Link to="/communities" className="link-muted">See all</Link>
        </div>
        <ul className="space-y-2.5">
          {data.communities.slice(0, 3).map((community) => (
            <li key={community.id} className="flex items-center gap-2">
              <Link to={`/communities/${community.id}`} className="min-w-0 flex-1 hover:no-underline">
                <p className="truncate text-xs font-semibold text-ink">{community.name}</p>
                <p className="text-[10px] text-slate-500">{community.memberCount} members</p>
              </Link>
              <button
                type="button"
                onClick={() => join(community)}
                className={`btn px-2.5 py-1 text-[11px] ${
                  community.member ? 'border border-line bg-white text-slate-500' : 'bg-sky text-white hover:bg-[#63bcdc]'
                }`}
              >
                {community.member ? 'Leave' : 'Join'}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card card-pad">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="section-title">Popular Skills</h2>
          <Link to="/exchanges" className="link-muted">Explore</Link>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {data.skills.slice(0, 6).map((skill) => (
            <Link key={skill.id} to={`/search?skill=${encodeURIComponent(skill.name)}`} className="chip hover:no-underline">
              {skill.name}
            </Link>
          ))}
          {data.skills.length === 0 ? <p className="text-xs text-slate-500">No skills yet.</p> : null}
        </div>
      </section>

      <section className="card card-pad">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="section-title">Project Collaboration</h2>
          <Link to="/projects" className="link-muted">See all</Link>
        </div>
        <ul className="space-y-3">
          {data.projects.map((project) => (
            <li key={project.id} className="rounded-xl border border-line p-2.5">
              <Link to={`/projects/${project.id}`} className="flex items-center justify-between gap-2 hover:no-underline">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-ink">{project.title}</span>
                  <span className="block truncate text-[10px] text-slate-500">
                    Looking for {project.requiredSkills.join(', ') || 'collaborators'}
                  </span>
                </span>
                <ChevronRight size={14} className="text-slate-400" />
              </Link>
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
                <span>{Math.max(0, project.teamSize - project.memberCount)} spots</span>
                <Link to={`/projects/${project.id}`} className="rounded-md bg-navy px-2 py-0.5 text-[10px] font-semibold text-white hover:no-underline">
                  View
                </Link>
              </div>
            </li>
          ))}
          {data.projects.length === 0 ? <p className="text-xs text-slate-500">No open projects yet.</p> : null}
        </ul>
      </section>

      <section className="card card-pad">
        <div className="flex items-center gap-2">
          <Avatar user={{ fullName: 'SkillBank' }} size={30} />
          <p className="text-[11px] leading-snug text-slate-500">
            SkillBank is for university students only. Invite a classmate to exchange skills.
          </p>
        </div>
      </section>
    </aside>
  )
}
