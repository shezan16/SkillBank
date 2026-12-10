import { Link } from 'react-router-dom'
import { Bookmark, FolderKanban, Settings, UserRound } from 'lucide-react'
import { Avatar } from './ui'
import { useAuth } from '../context/AuthContext'

function completeness(profile) {
  const checks = [
    profile?.profilePicture,
    profile?.coverImage,
    profile?.bio,
    profile?.studentId,
    profile?.teachSkills?.length,
    profile?.learnSkills?.length,
    profile?.githubUrl || profile?.linkedinUrl || profile?.portfolioUrl,
  ]
  const done = checks.filter(Boolean).length
  return Math.round((done / checks.length) * 100)
}

export default function ProfileSidebar() {
  const { user } = useAuth()
  const percent = completeness(user)

  return (
    <aside className="hidden w-[248px] shrink-0 space-y-4 xl:block">
      <section className="card overflow-hidden">
        <div className="h-[68px] bg-gradient-to-r from-sky/80 via-[#9BD8EC] to-[#D6EEF7]" />
        <div className="-mt-7 px-4 pb-4">
          <Link to={`/u/${user.id}`} aria-label="Your profile">
            <Avatar user={user} size={56} ring className="mx-auto" />
          </Link>
          <h2 className="mt-2 text-center text-sm font-bold text-ink">{user.fullName}</h2>
          <p className="text-center text-[11px] leading-snug text-slate-500">
            {user.university}
            <br />
            {user.department}
            {user.semester ? ` • ${user.semester}${user.semester === 1 ? 'st' : user.semester === 2 ? 'nd' : user.semester === 3 ? 'rd' : 'th'} Year` : ''}
          </p>

          <div className="mt-3 flex items-center justify-between border-y border-line py-2 text-[11px]">
            <div>
              <p className="font-semibold text-slate-500">Connections</p>
              <p className="text-sm font-bold text-ink">{user.connectionCount}</p>
            </div>
            <div className="text-right">
              <p className="font-semibold text-slate-500">Profile</p>
              <p className="text-sm font-bold text-ink">{percent}% complete</p>
            </div>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EDE7D6]">
            <div className="h-full rounded-full bg-sky" style={{ width: `${percent}%` }} />
          </div>

          <Link to={`/u/${user.id}`} className="btn-primary mt-3 w-full py-1.5 text-xs">
            <UserRound size={14} /> View Profile
          </Link>
          <div className="mt-1.5 space-y-1.5">
            <Link to="/projects" className="btn-ghost w-full py-1.5 text-xs">
              <FolderKanban size={14} /> My Projects
            </Link>
            <Link to="/saved" className="btn-ghost w-full py-1.5 text-xs">
              <Bookmark size={14} /> Saved
            </Link>
            <Link to="/profile/edit" className="btn-ghost w-full py-1.5 text-xs">
              <Settings size={14} /> Settings
            </Link>
          </div>
        </div>
      </section>

      <section className="card card-pad">
        <div className="mb-1.5 flex items-center justify-between">
          <h3 className="section-title">Profile Summary</h3>
          <Link to="/profile/edit" className="link-muted">Edit</Link>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-600">
          {user.bio || 'Add a short bio so classmates know what you study and what you want to build.'}
        </p>
        {user.teachSkills?.length ? (
          <div className="mt-2 flex flex-wrap gap-1">
            {user.teachSkills.slice(0, 3).map((skill) => (
              <span key={skill.id} className="chip">{skill.name}</span>
            ))}
          </div>
        ) : (
          <Link to="/profile/edit" className="mt-2 inline-block text-[11px] font-semibold text-navy">
            + Add skills you can teach
          </Link>
        )}
      </section>
    </aside>
  )
}
