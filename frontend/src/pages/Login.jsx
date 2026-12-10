import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, GraduationCap, ShieldCheck, Users } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { errorMessage } from '../services/api'
import { Spinner } from '../components/ui'

export default function Login() {
  const { login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState({})

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      const user = await login(form)
      toast.success(`Welcome back, ${user.fullName.split(' ')[0]}`)
      navigate(user.role === 'ADMIN' ? '/admin' : location.state?.from || '/', { replace: true })
    } catch (error) {
      const message = errorMessage(error)
      setErrors(error.response?.data?.fieldErrors || {})
      toast.error(message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-line bg-white shadow-card md:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-b from-sky/60 via-[#BFE3F1] to-[#E8F4F9] p-8 md:flex">
        <img
          src="/Logo.jpeg"
          alt=""
          aria-hidden="true"
          className="absolute -right-10 -top-10 h-48 w-48 rounded-3xl opacity-20"
        />
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-navy/70">SkillBank</p>
          <h1 className="mt-3 font-serif text-3xl font-bold leading-tight text-deep">
            Connect. Share.
            <br />
            Learn. Grow.
          </h1>
          <p className="mt-3 max-w-xs text-sm text-deep/80">
            The students-only network for skill exchange, student communities and project collaboration.
          </p>
        </div>
        <ul className="space-y-3 text-sm text-deep/90">
          <Feature icon={GraduationCap} text="Built only for university students" />
          <Feature icon={Users} text="Find peers who teach what you want to learn" />
          <Feature icon={ShieldCheck} text="Student verification keeps the network trusted" />
        </ul>
      </div>

      <div className="p-6 sm:p-8">
        <h2 className="font-serif text-2xl font-bold text-ink">Log in</h2>
        <p className="mt-1 text-sm text-slate-500">Welcome back to your student network.</p>

        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          <label className="block">
            <span className="field-label">University email</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              className="field"
              placeholder="you@university.edu"
            />
            {errors.email ? <span className="mt-1 block text-xs text-red-600">{errors.email}</span> : null}
          </label>
          <label className="block">
            <span className="field-label">Password</span>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                className="field pr-10"
                placeholder="Your password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-400 hover:text-slate-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-xs font-semibold text-navy">
              Forgot password?
            </Link>
          </div>

          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? <Spinner size={16} /> : null} Log in
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          New student?{' '}
          <Link to="/register" className="font-semibold text-navy">
            Create an account
          </Link>
        </p>
        <p className="mt-4 rounded-lg bg-[#FBF7EC] px-3 py-2 text-[11px] leading-relaxed text-slate-500">
          Demo student: <strong>aisha@skillbank.demo</strong> / <strong>Password@123</strong>. Admin:
          <strong> admin@skillbank.local</strong> / <strong>Admin@12345</strong> (dev profile only).
        </p>
      </div>
    </div>
  )
}

function Feature({ icon: Icon, text }) {
  return (
    <li className="flex items-center gap-2.5">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/70 text-navy">
        <Icon size={16} />
      </span>
      {text}
    </li>
  )
}
