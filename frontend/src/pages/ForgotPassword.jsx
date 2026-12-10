import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { authApi, errorMessage } from '../services/api'
import { Spinner } from '../components/ui'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { data } = await authApi.forgot({ email })
      setResult(data)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">
      <h1 className="font-serif text-2xl font-bold text-ink">Forgot your password?</h1>
      <p className="mt-1 text-sm text-slate-500">
        Enter your university email. In this local version the reset link is shown on screen because no email service is
        connected yet.
      </p>

      {result ? (
        <div className="mt-5 space-y-4">
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
            <p>{result.message}</p>
          </div>
          {result.resetToken ? (
            <div className="rounded-xl border border-line bg-[#FBF7EC] p-3">
              <p className="text-xs font-semibold text-slate-600">Development reset token</p>
              <p className="mt-1 break-all font-mono text-[11px] text-slate-700">{result.resetToken}</p>
              <Link
                to={`/reset-password?token=${encodeURIComponent(result.resetToken)}`}
                className="btn-primary mt-3 w-full"
              >
                Open reset page
              </Link>
            </div>
          ) : null}
          <Link to="/login" className="btn-ghost w-full">Back to log in</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-4">
          <label className="block">
            <span className="field-label">University email</span>
            <input
              type="email"
              required
              className="field"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@university.edu"
            />
          </label>
          {error ? <p className="text-xs text-red-600">{error}</p> : null}
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? <Spinner size={16} /> : null} Send reset link
          </button>
          <p className="text-center text-xs text-slate-500">
            <Link to="/login" className="font-semibold text-navy">Back to log in</Link>
          </p>
        </form>
      )}
    </div>
  )
}
