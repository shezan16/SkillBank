import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi, errorMessage } from '../services/api'
import { useToast } from '../context/ToastContext'
import { Spinner } from '../components/ui'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState({ token: params.get('token') || '', password: '', confirmPassword: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await authApi.reset(form)
      toast.success('Password updated. Please log in.')
      navigate('/login')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">
      <h1 className="font-serif text-2xl font-bold text-ink">Set a new password</h1>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <label className="block">
          <span className="field-label">Reset token</span>
          <input
            className="field font-mono text-xs"
            required
            value={form.token}
            onChange={(event) => setForm({ ...form, token: event.target.value })}
          />
        </label>
        <label className="block">
          <span className="field-label">New password</span>
          <input
            type="password"
            required
            minLength={8}
            className="field"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
        </label>
        <label className="block">
          <span className="field-label">Confirm new password</span>
          <input
            type="password"
            required
            minLength={8}
            className="field"
            value={form.confirmPassword}
            onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
          />
        </label>
        {error ? <p className="text-xs text-red-600">{error}</p> : null}
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? <Spinner size={16} /> : null} Update password
        </button>
        <p className="text-center text-xs text-slate-500">
          <Link to="/login" className="font-semibold text-navy">Back to log in</Link>
        </p>
      </form>
    </div>
  )
}
