import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Users } from 'lucide-react'
import StudentCard, { PersonRow } from '../components/StudentCard'
import { Avatar, EmptyState, ErrorState, PageLoader, Spinner, Tabs } from '../components/ui'
import { networkApi } from '../services/api'
import { errorMessage } from '../services/api'
import { useToast } from '../context/ToastContext'

export default function Network() {
  const toast = useToast()
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('connections')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data: overview } = await networkApi.overview()
      setData(overview)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const act = async (action, id, message) => {
    setBusyId(id)
    try {
      await action(id)
      toast.success(message)
      await load()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusyId(null)
    }
  }

  if (loading) return <div className="card"><PageLoader label="Loading your network" /></div>
  if (error) return <div className="card"><ErrorState message={error} onRetry={load} /></div>

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink">My Network</h1>
          <p className="text-sm text-slate-500">
            {data.connections.length} connections • {data.incomingRequests.length} pending requests
          </p>
        </div>
        <Link to="/search" className="btn-primary">
          <Search size={15} /> Find students
        </Link>
      </div>

      <div className="card card-pad pt-1">
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { value: 'connections', label: 'Connections', count: data.connections.length },
            { value: 'requests', label: 'Requests', count: data.incomingRequests.length },
            { value: 'sent', label: 'Sent', count: data.outgoingRequests.length },
            { value: 'suggestions', label: 'Suggested' },
            { value: 'following', label: 'Following', count: data.following.length },
          ]}
        />

        <div className="pt-4">
          {tab === 'connections' ? (
            data.connections.length === 0 ? (
              <EmptyState icon={Users} title="No connections yet" description="Connect with classmates to see their posts and grow your network." />
            ) : (
              <ul className="divide-y divide-line">
                {data.connections.map((connection) => (
                  <li key={connection.id} className="flex items-center gap-3 py-3">
                    <Link to={`/u/${connection.user.id}`}><Avatar user={connection.user} size={44} /></Link>
                    <div className="min-w-0 flex-1">
                      <Link to={`/u/${connection.user.id}`} className="block truncate text-sm font-semibold text-ink">
                        {connection.user.fullName}
                      </Link>
                      <p className="truncate text-[11px] text-slate-500">
                        {[connection.user.department, connection.user.university].filter(Boolean).join(' • ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn-ghost px-3 py-1 text-xs"
                      onClick={() => act(networkApi.remove, connection.id, 'Connection removed')}
                      disabled={busyId === connection.id}
                    >
                      {busyId === connection.id ? <Spinner size={13} /> : null} Remove
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : null}

          {tab === 'requests' ? (
            data.incomingRequests.length === 0 ? (
              <EmptyState title="No pending requests" description="New connection requests will appear here." />
            ) : (
              <ul className="divide-y divide-line">
                {data.incomingRequests.map((request) => (
                  <li key={request.id} className="flex flex-wrap items-center gap-3 py-3">
                    <Link to={`/u/${request.user.id}`}><Avatar user={request.user} size={44} /></Link>
                    <div className="min-w-0 flex-1">
                      <Link to={`/u/${request.user.id}`} className="block truncate text-sm font-semibold text-ink">
                        {request.user.fullName}
                      </Link>
                      <p className="truncate text-[11px] text-slate-500">{request.user.university}</p>
                    </div>
                    <button
                      type="button"
                      className="btn-primary px-3 py-1 text-xs"
                      onClick={() => act(networkApi.accept, request.id, 'Connection accepted')}
                      disabled={busyId === request.id}
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      className="btn-ghost px-3 py-1 text-xs"
                      onClick={() => act(networkApi.reject, request.id, 'Request rejected')}
                      disabled={busyId === request.id}
                    >
                      Reject
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : null}

          {tab === 'sent' ? (
            data.outgoingRequests.length === 0 ? (
              <EmptyState title="No sent requests" description="Requests you send will appear here until they are answered." />
            ) : (
              <ul className="divide-y divide-line">
                {data.outgoingRequests.map((request) => (
                  <li key={request.id} className="flex items-center gap-3 py-3">
                    <Avatar user={request.user} size={40} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{request.user.fullName}</p>
                      <p className="text-[11px] text-slate-500">Waiting for a response</p>
                    </div>
                    <button
                      type="button"
                      className="btn-ghost px-3 py-1 text-xs"
                      onClick={() => act(networkApi.cancel, request.id, 'Request cancelled')}
                      disabled={busyId === request.id}
                    >
                      Cancel
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : null}

          {tab === 'suggestions' ? (
            data.suggestions.length === 0 ? (
              <EmptyState icon={Users} title="No suggestions now" description="Add skills to your profile to get better matches." />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {data.suggestions.map((student) => (
                  <div key={student.id} className="rounded-xl border border-line p-3">
                    <StudentCard student={student} onChanged={load} />
                  </div>
                ))}
              </div>
            )
          ) : null}

          {tab === 'following' ? (
            data.following.length === 0 ? (
              <EmptyState title="You follow no students" description="Follow students to see their public posts in your feed." />
            ) : (
              <ul className="space-y-1">
                {data.following.map((student) => (
                  <li key={student.id}>
                    <PersonRow student={student} />
                  </li>
                ))}
              </ul>
            )
          ) : null}
        </div>
      </div>
    </div>
  )
}
