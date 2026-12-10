import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Clock, LogOut, ShieldCheck, UserRound } from 'lucide-react'
import Logo from '../components/Logo'
import { useAuth } from '../context/AuthContext'

export default function Verification() {
  const { user, logout, refresh } = useAuth()
  const navigate = useNavigate()

  const pending = user?.status === 'PENDING'
  const rejected = user?.status === 'REJECTED'

  const onLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-cream px-4 py-10">
      <Logo size={56} />
      <div className="mt-6 w-full max-w-lg rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">
        <div
          className={`grid h-12 w-12 place-items-center rounded-2xl ${
            pending ? 'bg-amber-50 text-amber-600' : rejected ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'
          }`}
        >
          {pending ? <Clock size={22} /> : rejected ? <AlertTriangle size={22} /> : <ShieldCheck size={22} />}
        </div>
        <h1 className="mt-4 font-serif text-2xl font-bold text-ink">
          {pending ? 'Verification is pending' : rejected ? 'Verification was rejected' : 'Account verified'}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {pending
            ? 'An admin must check your university details before you can use the network. This page refreshes your status when you open it.'
            : rejected
              ? 'An admin could not confirm your student details. Update your profile and ask the admin to review it again.'
              : 'Your student account is verified. You can use every SkillBank feature.'}
        </p>

        {rejected && user?.rejectionReason ? (
          <p className="mt-3 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700">
            Reason: {user.rejectionReason}
          </p>
        ) : null}

        <dl className="mt-5 space-y-2 rounded-xl border border-line bg-[#FBF7EC] p-3 text-sm">
          <Row label="Name" value={user?.fullName} />
          <Row label="University" value={user?.university} />
          <Row label="Student ID" value={user?.studentId} />
          <Row label="Status" value={user?.status} />
        </dl>

        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => refresh()}>
            Check status again
          </button>
          <button type="button" className="btn-ghost" onClick={() => navigate(`/u/${user.id}`)}>
            <UserRound size={15} /> My profile
          </button>
          <button type="button" className="btn-ghost" onClick={onLogout}>
            <LogOut size={15} /> Log out
          </button>
        </div>
        {!pending && !rejected ? (
          <button type="button" className="btn-primary mt-3 w-full" onClick={() => navigate('/')}>
            Go to the feed
          </button>
        ) : (
          <p className="mt-4 text-[11px] text-slate-400">
            In this initial version an admin verifies accounts from the admin dashboard. Email verification alone does not
            prove student status.
          </p>
        )}
      </div>
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-ink">{value || '—'}</dd>
    </div>
  )
}
