import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Search,
  Settings,
  User,
  X,
} from 'lucide-react'
import Logo from './Logo'
import NotificationBell from './NotificationBell'
import { Avatar } from './ui'
import { useAuth } from '../context/AuthContext'
import { messageApi, notificationApi } from '../services/api'

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/network', label: 'My Network' },
  { to: '/communities', label: 'Communities' },
  { to: '/exchanges', label: 'Skill Exchange' },
  { to: '/projects', label: 'Projects' },
]

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [query, setQuery] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [badge, setBadge] = useState({ notifications: 0, messages: 0 })
  const menuRef = useRef(null)

  useEffect(() => {
    setMobileOpen(false)
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const [notifications, conversations] = await Promise.all([
          notificationApi.unreadCount(),
          messageApi.conversations(),
        ])
        if (!active) return
        setBadge({
          notifications: notifications.data.count || 0,
          messages: (conversations.data || []).reduce((sum, item) => sum + (item.unreadCount || 0), 0),
        })
      } catch {
        // Badges are optional; ignore failures.
      }
    }
    if (user) {
      load()
      const timer = window.setInterval(load, 45000)
      return () => {
        active = false
        window.clearInterval(timer)
      }
    }
    return () => {
      active = false
    }
  }, [user, location.pathname])

  useEffect(() => {
    const onClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  if (!user) return null

  const submitSearch = (event) => {
    event.preventDefault()
    navigate(`/search?q=${encodeURIComponent(query.trim())}`)
  }

  const onLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-cream/95 backdrop-blur">
      <div className="mx-auto flex h-[68px] max-w-[1280px] items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          className="rounded-lg p-2 text-slate-600 hover:bg-white lg:hidden"
          onClick={() => setMobileOpen((open) => !open)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <Logo />

        <form onSubmit={submitSearch} className="relative ml-2 hidden min-w-0 flex-1 md:block lg:max-w-[340px]">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search students, universities, skills"
            aria-label="Search students, universities, skills"
            className="field rounded-full border-line bg-white py-2 pl-10 pr-4"
          />
        </form>

        <nav className="ml-auto hidden items-center gap-0.5 xl:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1 xl:ml-0">
          <Link
            to="/messages"
            aria-label="Messages"
            className="relative rounded-lg p-2.5 text-slate-600 hover:bg-white hover:text-navy"
          >
            <MessageSquare size={19} />
            {badge.messages > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-navy px-1 text-[10px] font-bold text-white">
                {badge.messages > 9 ? '9+' : badge.messages}
              </span>
            ) : null}
          </Link>
          <NotificationBell
            unread={badge.notifications}
            onRead={(count) =>
              setBadge((current) => ({ ...current, notifications: Math.max(0, current.notifications - count) }))
            }
          />

          <div className="relative ml-1" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="flex items-center gap-2 rounded-xl border border-line bg-white px-2 py-1.5 text-left hover:bg-white"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <Avatar user={user} size={32} />
              <span className="hidden max-w-[120px] truncate text-xs font-semibold text-ink sm:block">
                {user.fullName}
              </span>
              <ChevronDown size={14} className="hidden text-slate-400 sm:block" />
            </button>
            {menuOpen ? (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-card"
              >
                <div className="border-b border-line px-3 py-2">
                  <p className="truncate text-sm font-semibold text-ink">{user.fullName}</p>
                  <p className="truncate text-xs text-slate-500">{user.university}</p>
                </div>
                <MenuItem to={`/u/${user.id}`} icon={User} label="View profile" />
                <MenuItem to="/profile/edit" icon={Settings} label="Edit profile" />
                <MenuItem to="/saved" icon={Search} label="Saved posts" />
                {isAdmin ? <MenuItem to="/admin" icon={LayoutDashboard} label="Admin dashboard" /> : null}
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-cream"
                >
                  <LogOut size={15} /> Log out
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {mobileOpen ? (
        <div className="border-t border-line bg-white px-4 py-3 lg:hidden">
          <form onSubmit={submitSearch} className="relative mb-2">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search students, universities, skills"
              className="field rounded-full pl-10"
            />
          </form>
          <div className="grid grid-cols-2 gap-1">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink to="/messages" className="nav-link">Messages</NavLink>
            <NavLink to="/notifications" className="nav-link">Notifications</NavLink>
            {isAdmin ? <NavLink to="/admin" className="nav-link">Admin</NavLink> : null}
          </div>
        </div>
      ) : null}
    </header>
  )
}

function MenuItem({ to, icon: Icon, label }) {
  return (
    <Link
      to={to}
      role="menuitem"
      className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-cream hover:no-underline"
    >
      <Icon size={15} /> {label}
    </Link>
  )
}
