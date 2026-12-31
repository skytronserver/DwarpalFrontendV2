import { useEffect, useState } from 'react'
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react'
import { EmployeeAvatar } from '../components/EmployeeAvatar'
import { ProtectedFileLink } from '../components/ProtectedFileLink'
import { getApiError } from '../services/api'
import {
  getPendingGuestChanges,
  getPendingGuestInvitations,
  reviewGuestChange,
  reviewGuestInvitation,
  type PendingGuestChange,
  type PendingGuestInvitation,
} from '../services/guestService'

function formatPendingDepartments(item: PendingGuestInvitation): string {
  if (item.departments && item.departments.length > 0) {
    return item.departments
      .map((dept) => {
        if (typeof dept === 'object' && dept !== null) return dept.name
        return typeof dept === 'string' ? dept : `Department #${dept}`
      })
      .join(', ')
  }
  if (item.department_name) return item.department_name
  if (typeof item.department === 'object' && item.department !== null) {
    return item.department.name
  }
  if (item.department !== undefined && item.department !== null) {
    return String(item.department)
  }
  if (item.department_ids && item.department_ids.length > 0) {
    return item.department_ids.map((id) => `Department #${id}`).join(', ')
  }
  return ''
}

interface GuestApprovalPageProps {
  embedded?: boolean
  onApproved?: (message: string) => void
  onCountChange?: (count: number) => void
}

export default function GuestApprovalPage({
  embedded = false,
  onApproved,
  onCountChange,
}: GuestApprovalPageProps) {
  const [tab, setTab] = useState<'invitations' | 'changes'>('invitations')
  const [invitations, setInvitations] = useState<PendingGuestInvitation[]>([])
  const [changes, setChanges] = useState<PendingGuestChange[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [rejecting, setRejecting] = useState('')
  const [reason, setReason] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [pendingInvitations, pendingChanges] = await Promise.all([
        getPendingGuestInvitations(),
        getPendingGuestChanges(),
      ])
      setInvitations(pendingInvitations)
      setChanges(pendingChanges)
      onCountChange?.(pendingInvitations.length + pendingChanges.length)
    } catch (err) {
      setError(getApiError(err, 'Failed to load pending guest requests.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let ignore = false

    Promise.all([getPendingGuestInvitations(), getPendingGuestChanges()])
      .then(([pendingInvitations, pendingChanges]) => {
        if (ignore) return
        setInvitations(pendingInvitations)
        setChanges(pendingChanges)
        onCountChange?.(pendingInvitations.length + pendingChanges.length)
      })
      .catch((err) => {
        if (!ignore) {
          setError(getApiError(err, 'Failed to load pending guest requests.'))
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [onCountChange])

  const reviewInvitation = async (id: number, action: 'approve' | 'reject') => {
    if (action === 'reject' && !reason.trim()) {
      setError('Rejection reason is required.')
      return
    }
    setBusy(`invitation-${id}`)
    setError('')
    setSuccess('')
    try {
      await reviewGuestInvitation(id, action === 'approve' ? { action: 'approve' } : { action: 'reject', rejection_reason: reason.trim() })
      setInvitations((prev) => {
        const next = prev.filter((item) => item.invitation_id !== id)
        onCountChange?.(next.length + changes.length)
        return next
      })
      setRejecting('')
      setReason('')
      const msg = `Guest invitation #${id} ${action}d.`
      setSuccess(msg)
      if (action === 'approve') {
        onApproved?.(msg)
      }
    } catch (err) {
      setError(getApiError(err, 'Failed to review guest invitation.'))
    } finally {
      setBusy('')
    }
  }

  const reviewChange = async (id: number, action: 'approve' | 'reject') => {
    if (action === 'reject' && !reason.trim()) {
      setError('Rejection reason is required.')
      return
    }
    setBusy(`change-${id}`)
    setError('')
    setSuccess('')
    try {
      await reviewGuestChange(id, action === 'approve' ? { action: 'approve' } : { action: 'reject', rejection_reason: reason.trim() })
      setChanges((prev) => {
        const next = prev.filter((item) => item.change_request_id !== id)
        onCountChange?.(invitations.length + next.length)
        return next
      })
      setRejecting('')
      setReason('')
      const msg = `Visit change request #${id} ${action}d.`
      setSuccess(msg)
      if (action === 'approve') {
        onApproved?.(msg)
      }
    } catch (err) {
      setError(getApiError(err, 'Failed to review visit change request.'))
    } finally {
      setBusy('')
    }
  }

  return (
    <div className={embedded ? 'w-full space-y-5' : 'w-full space-y-6 p-6'}>
      {embedded ? (
        <div className="flex justify-end">
          <button onClick={load} className="inline-flex items-center gap-2 rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs font-semibold cursor-pointer"><RefreshCw className={loading ? 'animate-spin' : ''} size={15} />Refresh</button>
        </div>
      ) : (
        <div className="flex items-center justify-between">
          <div><h1 className="text-[22px] font-bold">Guest Approvals</h1><p className="mt-1 text-xs text-[#6b7280]">Review guest invitations and visit schedule changes</p></div>
          <button onClick={load} className="inline-flex items-center gap-2 rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs font-semibold cursor-pointer"><RefreshCw className={loading ? 'animate-spin' : ''} size={15} />Refresh</button>
        </div>
      )}
      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{error}</div>}
      {success && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">{success}</div>}
      <div className="flex gap-2 border-b">
        <button onClick={() => setTab('invitations')} className={`px-4 py-2 text-xs font-semibold ${tab === 'invitations' ? 'border-b-2 border-[#058c59] text-[#058c59]' : 'text-[#6b7280]'}`}>Invitations ({invitations.length})</button>
        <button onClick={() => setTab('changes')} className={`px-4 py-2 text-xs font-semibold ${tab === 'changes' ? 'border-b-2 border-[#058c59] text-[#058c59]' : 'text-[#6b7280]'}`}>Schedule Changes ({changes.length})</button>
      </div>

      {loading ? <div className="rounded-xl border bg-white p-8 text-center text-xs">Loading pending requests...</div> : tab === 'invitations' ? (
        invitations.length === 0 ? <div className="rounded-xl border bg-white p-8 text-center text-xs">No pending guest invitations.</div> :
          <div className="space-y-3">{invitations.map((item) => {
            const id = item.invitation_id
            const rejectKey = `invitation-${id}`
            const departmentLabel = formatPendingDepartments(item)
            return <div key={id} className="rounded-xl border bg-white p-5">
              <div className="flex flex-wrap justify-between gap-3"><div className="flex items-center gap-3"><EmployeeAvatar src={item.guest.guest_image} name={item.guest.full_name} initials={item.guest.full_name.slice(0, 1).toUpperCase()} size="md" /><div><h2 className="text-sm font-bold">{item.guest.full_name}</h2><p className="text-xs text-[#6b7280]">{item.guest.phone_number} · #{id}</p></div></div><div className="flex gap-2"><button onClick={() => setRejecting(rejecting === rejectKey ? '' : rejectKey)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"><XCircle size={14} />Reject</button><button disabled={busy === rejectKey} onClick={() => reviewInvitation(id, 'approve')} className="inline-flex items-center gap-1 rounded-lg bg-[#058c59] px-3 py-2 text-xs font-semibold text-white"><CheckCircle2 size={14} />Approve</button></div></div>
              <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                <p><b>Visit:</b> {new Date(item.visit_start_at).toLocaleString()} – {new Date(item.visit_end_at).toLocaleString()}</p>
                <p><b>Reason:</b> {item.reason}</p>
                <p><b>Company:</b> {item.guest.company || '-'}</p>
                <p><b>Designation:</b> {item.guest.designation || '-'}</p>
                {departmentLabel && <p><b>Department(s):</b> {departmentLabel}</p>}
                {item.guest.id_proof_file && <p><b>ID proof:</b> <ProtectedFileLink url={item.guest.id_proof_file} className="font-semibold text-[#058c59] underline">View Document</ProtectedFileLink></p>}
              </div>
              {rejecting === rejectKey && <div className="mt-3 flex gap-2"><input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Rejection reason" className="flex-1 rounded border px-3 py-2 text-xs" /><button onClick={() => reviewInvitation(id, 'reject')} className="rounded bg-red-600 px-3 text-xs font-semibold text-white">Confirm Reject</button></div>}
            </div>
          })}</div>
      ) : (
        changes.length === 0 ? <div className="rounded-xl border bg-white p-8 text-center text-xs">No pending visit changes.</div> :
          <div className="space-y-3">{changes.map((item) => {
            const id = item.change_request_id
            const rejectKey = `change-${id}`
            return <div key={id} className="rounded-xl border bg-white p-5">
              <div className="flex flex-wrap justify-between gap-3"><div><h2 className="text-sm font-bold">{item.guest.full_name}</h2><p className="text-xs text-[#6b7280]">{item.change_type} · Request #{id}</p></div><div className="flex gap-2"><button onClick={() => setRejecting(rejecting === rejectKey ? '' : rejectKey)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"><XCircle size={14} />Reject</button><button disabled={busy === rejectKey} onClick={() => reviewChange(id, 'approve')} className="inline-flex items-center gap-1 rounded-lg bg-[#058c59] px-3 py-2 text-xs font-semibold text-white"><CheckCircle2 size={14} />Approve</button></div></div>
              <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2"><p><b>Current:</b> {new Date(item.current_visit_start_at).toLocaleString()} – {new Date(item.current_visit_end_at).toLocaleString()}</p><p><b>Requested:</b> {item.requested_start_at ? new Date(item.requested_start_at).toLocaleString() : 'Same'} – {new Date(item.requested_end_at).toLocaleString()}</p><p className="sm:col-span-2"><b>Reason:</b> {item.reason}</p></div>
              {rejecting === rejectKey && <div className="mt-3 flex gap-2"><input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Rejection reason" className="flex-1 rounded border px-3 py-2 text-xs" /><button onClick={() => reviewChange(id, 'reject')} className="rounded bg-red-600 px-3 text-xs font-semibold text-white">Confirm Reject</button></div>}
            </div>
          })}</div>
      )}
    </div>
  )
}
