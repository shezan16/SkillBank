import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Info } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { errorMessage } from '../services/api'
import { Spinner } from '../components/ui'
import UniversityAutocomplete from '../components/UniversityAutocomplete'

const initial = {
  fullName: '',
  email: '',
  studentId: '',
  university: '',
  department: '',
  semester: '1',
  password: '',
  confirmPassword: '',
}

export default function Register() {
  const { register } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      await register({ ...form, semester: Number(form.semester) })
      toast.success('Account created. Your student verification is pending.')
      navigate('/verification')
    } catch (error) {
      setErrors(error.response?.data?.fieldErrors || {})
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="w-full max-w-2xl rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">
      <h1 className="font-serif text-2xl font-bold text-ink">Join SkillBank</h1>
      <p className="mt-1 text-sm text-slate-500">
        Every account must belong to a university student. After you register, an admin verifies your student details.
      </p>

      <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Full name" error={errors.fullName} className="sm:col-span-2">
          <input className="field" value={form.fullName} onChange={update('fullName')} placeholder="Aisha Rahman" required />
        </Field>
        <Field label="University email" error={errors.email}>
          <input
            type="email"
            className="field"
            value={form.email}
            onChange={update('email')}
            placeholder="you@university.edu"
            required
          />
        </Field>
        <Field label="Student ID" error={errors.studentId}>
          <input className="field" value={form.studentId} onChange={update('studentId')} placeholder="2024CS1234" required />
        </Field>
        <UniversityAutocomplete
          label="University"
          name="university"
          value={form.university}
          onChange={(university) => setForm((current) => ({ ...current, university }))}
          error={errors.university}
          hint="Search the list, or type your own university name."
          required
        />
        <Field label="Department" error={errors.department}>
          <input
            className="field"
            value={form.department}
            onChange={update('department')}
            placeholder="Computer Science"
            required
          />
        </Field>
        <Field label="Current semester" error={errors.semester}>
          <select className="field" value={form.semester} onChange={update('semester')}>
            {Array.from({ length: 12 }, (_, index) => index + 1).map((value) => (
              <option key={value} value={value}>
                Semester {value}
              </option>
            ))}
          </select>
        </Field>
        <div className="hidden sm:block" />
        <Field label="Password" error={errors.password} hint="At least 8 characters.">
          <input
            type="password"
            className="field"
            value={form.password}
            onChange={update('password')}
            autoComplete="new-password"
            required
          />
        </Field>
        <Field label="Confirm password" error={errors.confirmPassword}>
          <input
            type="password"
            className="field"
            value={form.confirmPassword}
            onChange={update('confirmPassword')}
            autoComplete="new-password"
            required
          />
        </Field>

        <div className="sm:col-span-2 flex items-start gap-2 rounded-xl bg-[#FBF7EC] px-3 py-2.5 text-[11px] leading-relaxed text-slate-600">
          <Info size={14} className="mt-0.5 shrink-0 text-navy" />
          <p>
            You can add a profile photo and cover image after registration. Teachers, businesses and the general public
            cannot create student accounts.
          </p>
        </div>

        <div className="sm:col-span-2">
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? <Spinner size={16} /> : null} Create student account
          </button>
        </div>
      </form>

      <p className="mt-4 text-center text-sm text-slate-500">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-navy">
          Log in
        </Link>
      </p>
    </div>
  )
}

function Field({ label, error, hint, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="field-label">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs text-red-600">{error}</span> : null}
      {hint ? <span className="mt-1 block text-xs text-slate-400">{hint}</span> : null}
    </label>
  )
}
