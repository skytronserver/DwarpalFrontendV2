import { useEffect, useState, type FormEvent } from 'react'
import { RefreshCw, UserPlus } from 'lucide-react'
import { getApiError } from '../services/api'
import {
  createGuestInvitations,
  getMyGuestInvitations,
  requestGuestChange,
  type GuestInvitation,
} from '../services/guestService'

const emptyGuest = {
  full_name: '',
  phone_number: '',
  password: '',
  visit_start_at: '',
  visit_end_at: '',
  reason: '',
}

export default function GuestManagementPage() {
  const [guest, setGuest] = useState(emptyGuest)
  const [invitations, setInvitations] = useState<GuestInvitation[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [changeFor, setChangeFor] = useState<number | null>(null)
  const [changeType, setChangeType] = useState<'POSTPONEMENT' | 'PREPONEMENT' | 'EXTENSION'>('POSTPONEMENT')
  const [changeStart, setChangeStart] = useState('')
  const [changeEnd, setChangeEnd] = useState('')
  const [changeReason, setChangeReason] = useState('')
  const [guestImage, setGuestImage] = useState<File | null>(null)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      setInvitations(await getMyGuestInvitations())
    } catch (err) {
      setError(getApiError(err, 'Failed to load guest invitations.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const submitGuestFixed = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSubmitting(true)
    try {
      const payload = [{
        ...guest,
        visit_start_at: new Date(guest.visit_start_at).toISOString(),
        visit_end_at: new Date(guest.visit_end_at).toISOString(),
      }]

      await createGuestInvitations(payload, [guestImage])
      setGuest(emptyGuest)
      setGuestImage(null)
      setSuccess('Guest invitation submitted for Admin approval.')
      await load()
    } catch (err) {
      setError(getApiError(err, 'Failed to submit guest invitation.'))
    } finally {
      setSubmitting(false)
    }
  }

  const submitChange = async (event: FormEvent) => {
    event.preventDefault()
    if (changeFor === null) return
    setError('')
    setSuccess('')
    setSubmitting(true)
    try {
      await requestGuestChange(changeFor, {
        change_type: changeType,
        ...(changeType === 'EXTENSION' ? {} : { requested_start_at: new Date(changeStart).toISOString() }),
        requested_end_at: new Date(changeEnd).toISOString(),
        reason: changeReason,
      })
      setChangeFor(null)
      setChangeReason('')
      setSuccess('Visit change request submitted for Admin approval.')
      await load()
    } catch (err) {
      setError(getApiError(err, 'Failed to submit visit change request.'))
    } finally {
      setSubmitting(false)
    }
  }

  const field = (key: keyof typeof emptyGuest, label: string, type = 'text') => (
    <label className="text-xs font-semibold text-[#374151]">
      {label}
      <input
        type={type}
        required
        value={guest[key]}
        onChange={(event) => setGuest((prev) => ({ ...prev, [key]: event.target.value }))}
        className="mt-1 w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm font-normal"
      />
    </label>
  )

  return (
    <div className="w-full space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-[22px] font-bold">Guest Management</h1><p className="mt-1 text-xs text-[#6b7280]">Invite guests and track visit requests</p></div>
        <button onClick={load} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold"><RefreshCw className={loading ? 'animate-spin' : ''} size={15}/>Refresh</button>
      </div>
      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{error}</div>}
      {success && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">{success}</div>}

      <form onSubmit={submitGuestFixed} className="rounded-xl border border-[#e5e7eb] bg-white p-5">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-bold"><UserPlus size={17}/>Invite Guest</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {field('full_name', 'Full name')}
          {field('phone_number', 'Phone number')}
          {field('password', 'Guest password', 'password')}
          {field('visit_start_at', 'Visit start', 'datetime-local')}
          {field('visit_end_at', 'Visit end', 'datetime-local')}
          {field('reason', 'Reason')}
          <label className="text-xs font-semibold text-[#374151]">
            Guest image
            <input
              type="file"
              accept="image/*"
              onChange={(event) => setGuestImage(event.target.files?.[0] ?? null)}
              className="mt-1 w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm font-normal"
            />
          </label>
        </div>
        <button disabled={submitting} className="mt-4 rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60">{submitting ? 'Submitting...' : 'Submit Invitation'}</button>
      </form>

      <div className="space-y-3">
        <h2 className="text-sm font-bold">My Guests</h2>
        {loading ? <div className="rounded-xl border bg-white p-8 text-center text-xs">Loading...</div> : invitations.map((item) => (
          <div key={item.id} className="rounded-xl border border-[#e5e7eb] bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h3 className="text-sm font-bold">{item.full_name}</h3><p className="text-xs text-[#6b7280]">{item.phone_number} · {item.status}</p></div>
              {item.status === 'APPROVED' && <button onClick={() => setChangeFor(changeFor === item.id ? null : item.id)} className="rounded-lg border px-3 py-2 text-xs font-semibold">Request Schedule Change</button>}
            </div>
            <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2"><p><b>Visit:</b> {new Date(item.visit_start_at).toLocaleString()} – {new Date(item.visit_end_at).toLocaleString()}</p><p><b>Reason:</b> {item.reason}</p></div>
            {item.rejection_reason && <p className="mt-2 text-xs text-red-700">Invitation rejection: {item.rejection_reason}</p>}
            {(item.visit_change_requests?.length ?? 0) > 0 && <div className="mt-3 border-t pt-3 text-xs space-y-1">{item.visit_change_requests?.map((change) => <p key={change.id}>{change.change_type}: {change.status}{change.rejection_reason ? ` — ${change.rejection_reason}` : ''}</p>)}</div>}
            {changeFor === item.id && (
              <form onSubmit={submitChange} className="mt-4 grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-2">
                <label className="text-xs font-semibold">Change type<select value={changeType} onChange={(e) => setChangeType(e.target.value as typeof changeType)} className="mt-1 w-full rounded border p-2"><option>POSTPONEMENT</option><option>PREPONEMENT</option><option>EXTENSION</option></select></label>
                {changeType !== 'EXTENSION' && <label className="text-xs font-semibold">Requested start<input required type="datetime-local" value={changeStart} onChange={(e) => setChangeStart(e.target.value)} className="mt-1 w-full rounded border p-2"/></label>}
                <label className="text-xs font-semibold">Requested end<input required type="datetime-local" value={changeEnd} onChange={(e) => setChangeEnd(e.target.value)} className="mt-1 w-full rounded border p-2"/></label>
                <label className="text-xs font-semibold sm:col-span-2">Reason<input required value={changeReason} onChange={(e) => setChangeReason(e.target.value)} className="mt-1 w-full rounded border p-2"/></label>
                <button disabled={submitting} className="rounded bg-[#058c59] px-3 py-2 text-xs font-semibold text-white sm:w-fit">{submitting ? 'Submitting...' : 'Submit Request'}</button>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
