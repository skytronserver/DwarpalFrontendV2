import { useEffect, useState, type FormEvent } from 'react'
import { CalendarDays, Plus, RefreshCw } from 'lucide-react'
import { getApiError } from '../services/api'
import {
    createLeaveRequest,
    getMyLeaveRequests,
    type LeaveRequest,
} from '../services/leaveService'

const INITIAL_FORM = {
    from_date: '',
    to_date: '',
    reason: '',
}

export default function LeaveRequestPage() {
    const [requests, setRequests] = useState<LeaveRequest[]>([])
    const [form, setForm] = useState(INITIAL_FORM)
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const load = async () => {
        setLoading(true)
        setError('')
        try {
            setRequests(await getMyLeaveRequests())
        } catch (err) {
            setError(getApiError(err, 'Failed to load leave requests.'))
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        void load()
    }, [])

    const submit = async (event: FormEvent) => {
        event.preventDefault()
        setError('')
        setSuccess('')
        if (form.to_date < form.from_date) {
            setError('To date cannot be before from date.')
            return
        }
        setSubmitting(true)
        try {
            await createLeaveRequest({
                from_date: form.from_date,
                to_date: form.to_date,
                reason: form.reason.trim(),
            })
            setForm(INITIAL_FORM)
            setSuccess('Leave request submitted successfully for Admin approval.')
            await load()
        } catch (err) {
            setError(getApiError(err, 'Failed to submit leave request.'))
        } finally {
            setSubmitting(false)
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
                    <h1 className="text-[22px] font-bold text-[#111827]">Leave Management</h1>
                    <p className="mt-1 text-xs text-[#6b7280]">Submit leave requests and view their status</p>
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

            <form onSubmit={submit} className="rounded-xl border border-[#e5e7eb] bg-white p-5">
                <h2 className="mb-4 flex items-center gap-2 text-sm font-bold"><Plus size={17} /> Request Leave</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-semibold text-[#374151]">
                        From date
                        <input
                            required
                            type="date"
                            value={form.from_date}
                            onChange={(event) => setForm((prev) => ({ ...prev, from_date: event.target.value }))}
                            className="mt-1 w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm"
                        />
                    </label>
                    <label className="text-xs font-semibold text-[#374151]">
                        To date
                        <input
                            required
                            type="date"
                            value={form.to_date}
                            onChange={(event) => setForm((prev) => ({ ...prev, to_date: event.target.value }))}
                            className="mt-1 w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm"
                        />
                    </label>
                    <label className="text-xs font-semibold text-[#374151] sm:col-span-2">
                        Reason
                        <textarea
                            required
                            rows={3}
                            value={form.reason}
                            onChange={(event) => setForm((prev) => ({ ...prev, reason: event.target.value }))}
                            className="mt-1 w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm"
                        />
                    </label>
                </div>
                <button
                    type="submit"
                    disabled={submitting}
                    className="mt-4 rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                >
                    {submitting ? 'Submitting...' : 'Submit Leave Request'}
                </button>
            </form>

            <div className="space-y-3">
                <h2 className="flex items-center gap-2 text-sm font-bold"><CalendarDays size={17} /> My Leave Requests</h2>
                {loading ? (
                    <div className="rounded-xl border bg-white p-8 text-center text-xs text-[#6b7280]">Loading leave requests...</div>
                ) : requests.length === 0 ? (
                    <div className="rounded-xl border bg-white p-8 text-center text-xs text-[#6b7280]">No leave requests found.</div>
                ) : requests.map((item) => (
                    <div key={item.id} className="rounded-xl border border-[#e5e7eb] bg-white p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h3 className="text-sm font-bold">Leave #{item.id}</h3>
                                <p className="mt-1 text-xs text-[#6b7280]">
                                    {item.from_date === item.to_date ? item.from_date : `${item.from_date} – ${item.to_date}`} · {item.total_days} day(s)
                                </p>
                            </div>
                            <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass(item.status)}`}>
                                {item.status}{item.leave_type ? ` · ${item.leave_type}` : ''}
                            </span>
                        </div>
                        <p className="mt-3 text-xs text-[#374151]"><b>Reason:</b> {item.reason}</p>
                        {item.status === 'REJECTED' && item.rejection_reason && (
                            <p className="mt-2 text-xs text-red-700"><b>Rejection reason:</b> {item.rejection_reason}</p>
                        )}
                    </div>
                ))}
            </div>
        </div>
    )
}
