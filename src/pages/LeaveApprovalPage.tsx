import { useEffect, useState } from 'react'
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react'
import { ProtectedFileLink } from '../components/ProtectedFileLink'
import { getApiError } from '../services/api'
import {
    getLeaveHistory,
    getPendingLeaveRequests,
    reviewLeaveRequest,
    type LeaveRequest,
    type LeaveType,
} from '../services/leaveService'

export default function LeaveApprovalPage() {
    const [tab, setTab] = useState<'pending' | 'history'>('pending')
    const [pending, setPending] = useState<LeaveRequest[]>([])
    const [history, setHistory] = useState<LeaveRequest[]>([])
    const [loading, setLoading] = useState(true)
    const [busyId, setBusyId] = useState<number | null>(null)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [rejectingId, setRejectingId] = useState<number | null>(null)
    const [rejectionReason, setRejectionReason] = useState('')

    const load = async () => {
        setLoading(true)
        setError('')
        try {
            const [pendingRequests, leaveHistory] = await Promise.all([
                getPendingLeaveRequests(),
                getLeaveHistory(),
            ])
            setPending(pendingRequests)
            setHistory(leaveHistory)
        } catch (err) {
            setError(getApiError(err, 'Failed to load leave requests.'))
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        void load()
    }, [])

    const approve = async (item: LeaveRequest, leaveType: LeaveType) => {
        setBusyId(item.id)
        setError('')
        setSuccess('')
        try {
            await reviewLeaveRequest(item.id, { action: 'approve', leave_type: leaveType })
            setPending((prev) => prev.filter((request) => request.id !== item.id))
            setSuccess(`Leave request #${item.id} approved as ${leaveType}.`)
            await load()
        } catch (err) {
            setError(getApiError(err, 'Failed to approve leave request.'))
        } finally {
            setBusyId(null)
        }
    }

    const reject = async (item: LeaveRequest) => {
        if (!rejectionReason.trim()) {
            setError('Rejection reason is required.')
            return
        }
        setBusyId(item.id)
        setError('')
        setSuccess('')
        try {
            await reviewLeaveRequest(item.id, {
                action: 'reject',
                rejection_reason: rejectionReason.trim(),
            })
            setPending((prev) => prev.filter((request) => request.id !== item.id))
            setRejectingId(null)
            setRejectionReason('')
            setSuccess(`Leave request #${item.id} rejected.`)
            await load()
        } catch (err) {
            setError(getApiError(err, 'Failed to reject leave request.'))
        } finally {
            setBusyId(null)
        }
    }

    const statusClass = (status: LeaveRequest['status']) => {
        if (status === 'APPROVED') return 'bg-[#e9f7f0] text-[#058c59]'
        if (status === 'REJECTED') return 'bg-red-50 text-red-700'
        return 'bg-amber-50 text-amber-700'
    }

    return (
        <div className="w-full space-y-6 p-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-[22px] font-bold text-[#111827]">Leave Requests</h1>
                    <p className="mt-1 text-xs text-[#6b7280]">Review employee leave requests and leave history</p>
                </div>
                <button
                    type="button"
                    onClick={load}
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs font-semibold"
                >
                    <RefreshCw className={loading ? 'animate-spin' : ''} size={15} />
                    Refresh
                </button>
            </div>

            {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{error}</div>}
            {success && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">{success}</div>}

            <div className="flex gap-2 border-b border-[#e5e7eb]">
                <button
                    type="button"
                    onClick={() => setTab('pending')}
                    className={`px-4 py-2 text-xs font-semibold ${tab === 'pending' ? 'border-b-2 border-[#058c59] text-[#058c59]' : 'text-[#6b7280]'}`}
                >
                    Pending ({pending.length})
                </button>
                <button
                    type="button"
                    onClick={() => setTab('history')}
                    className={`px-4 py-2 text-xs font-semibold ${tab === 'history' ? 'border-b-2 border-[#058c59] text-[#058c59]' : 'text-[#6b7280]'}`}
                >
                    History ({history.length})
                </button>
            </div>

            {loading ? (
                <div className="rounded-xl border bg-white p-8 text-center text-xs text-[#6b7280]">Loading leave requests...</div>
            ) : tab === 'pending' ? (
                pending.length === 0 ? (
                    <div className="rounded-xl border bg-white p-8 text-center text-xs text-[#6b7280]">No pending leave requests.</div>
                ) : (
                    <div className="space-y-3">
                        {pending.map((item) => (
                            <div key={item.id} className="rounded-xl border border-[#e5e7eb] bg-white p-5">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <h2 className="text-sm font-bold">{item.employee_name}</h2>
                                        <p className="mt-0.5 text-xs text-[#6b7280]">
                                            {item.employee_code} · Leave #{item.id} · {item.total_days} day(s)
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setRejectingId(rejectingId === item.id ? null : item.id)
                                                setRejectionReason('')
                                            }}
                                            disabled={busyId === item.id}
                                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
                                        >
                                            <XCircle size={14} /> Reject
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => approve(item, 'PAID')}
                                            disabled={busyId === item.id}
                                            className="inline-flex items-center gap-1 rounded-lg bg-[#058c59] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                                        >
                                            <CheckCircle2 size={14} /> Approve Paid
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => approve(item, 'UNPAID')}
                                            disabled={busyId === item.id}
                                            className="inline-flex items-center gap-1 rounded-lg border border-[#058c59] px-3 py-2 text-xs font-semibold text-[#058c59] disabled:opacity-60"
                                        >
                                            Approve Unpaid
                                        </button>
                                    </div>
                                </div>
                                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                                    <p><b>Leave type:</b> {item.leave_category_label}</p>
                                    {item.supporting_document && (
                                    <p>
                                        <ProtectedFileLink
                                            url={item.supporting_document}
                                            className="font-semibold text-[#058c59] underline"
                                        >
                                            View supporting document
                                        </ProtectedFileLink>
                                    </p>
                                )}
                                    <p><b>Dates:</b> {item.from_date === item.to_date ? item.from_date : `${item.from_date} – ${item.to_date}`}</p>
                                    <p><b>Submitted:</b> {item.created_at ? new Date(item.created_at).toLocaleString() : '-'}</p>
                                    <p className="sm:col-span-2"><b>Reason:</b> {item.reason}</p>
                                </div>
                                {rejectingId === item.id && (
                                    <div className="mt-3 flex gap-2">
                                        <input
                                            value={rejectionReason}
                                            onChange={(event) => setRejectionReason(event.target.value)}
                                            placeholder="Rejection reason"
                                            className="flex-1 rounded-lg border border-[#d1d5db] px-3 py-2 text-xs"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => reject(item)}
                                            disabled={busyId === item.id}
                                            className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                                        >
                                            Confirm Reject
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )
            ) : history.length === 0 ? (
                <div className="rounded-xl border bg-white p-8 text-center text-xs text-[#6b7280]">No employee leave history.</div>
            ) : (
                <div className="space-y-3">
                    {history.map((item) => (
                        <div key={item.id} className="rounded-xl border border-[#e5e7eb] bg-white p-5">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h2 className="text-sm font-bold">{item.employee_name}</h2>
                                    <p className="mt-0.5 text-xs text-[#6b7280]">{item.employee_code} · Leave #{item.id}</p>
                                </div>
                                <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass(item.status)}`}>
                                    {item.status}{item.leave_type ? ` · ${item.leave_type}` : ''}
                                </span>
                            </div>
                            <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                                    <p><b>Leave type:</b> {item.leave_category_label}</p>
                                    {item.supporting_document && (
                                    <p>
                                        <ProtectedFileLink
                                            url={item.supporting_document}
                                            className="font-semibold text-[#058c59] underline"
                                        >
                                            View supporting document
                                        </ProtectedFileLink>
                                    </p>
                                )}
                                <p><b>Dates:</b> {item.from_date === item.to_date ? item.from_date : `${item.from_date} – ${item.to_date}`} · {item.total_days} day(s)</p>
                                <p><b>Reviewed by:</b> {item.reviewed_by_name || '-'}</p>
                                <p className="sm:col-span-2"><b>Reason:</b> {item.reason}</p>
                                {item.rejection_reason && <p className="sm:col-span-2 text-red-700"><b>Rejection reason:</b> {item.rejection_reason}</p>}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
