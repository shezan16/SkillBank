import { Link, Outlet } from 'react-router-dom'
import Logo from '../components/Logo'

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <header className="flex items-center justify-between px-4 py-5 sm:px-8">
        <Logo size={40} />
        <div className="flex items-center gap-3 text-sm">
          <Link to="/login" className="font-semibold text-navy">
            Log in
          </Link>
          <Link to="/register" className="btn-primary px-3 py-1.5">
            Join now
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-6">
        <Outlet />
      </main>
      <footer className="px-4 py-6 text-center text-xs text-slate-500">
        SkillBank is a students-only network. Teachers, businesses and the general public cannot register.
      </footer>
    </div>
  )
}
