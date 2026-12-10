import { Link } from 'react-router-dom'
import Logo from '../components/Logo'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-cream px-4 text-center">
      <Logo size={52} />
      <p className="font-serif text-5xl font-bold text-navy">404</p>
      <h1 className="text-lg font-semibold text-ink">This page does not exist</h1>
      <p className="max-w-sm text-sm text-slate-500">The link may be old, or the content was removed.</p>
      <Link to="/" className="btn-primary">Back to the feed</Link>
    </div>
  )
}
