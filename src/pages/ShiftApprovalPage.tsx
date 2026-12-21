import { useEffect, useState } from 'react'
import { CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react'
import { getApiError } from '../services/api'
import {
    getPendingShiftSubmissions,
    reviewShiftSubmission,
    type PendingShiftSubmission,
} from '../services/shiftService'

function getSubmissionId(item: PendingShiftSubmission): string {
    const raw = item.submission_id ?? item.id
    return raw !== undefined && raw !== null ? String(raw) : ''
}

function getSubmitterLabel(item: PendingShiftSubmission): string {
    const sub = item.submitted_by
    if (!sub) return ''
    if (typeof sub === 'string') return sub
    const fullName = [sub.first_name, sub.last_name].filter(Boolean).join(' ')
    return sub.name || fullName || sub.phone_number || ''
}

export default function ShiftApprovalPage() {
    const [submissions, setSubmissions] = useState<PendingShiftSubmission[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')

    const [rejectingId, setRejectingId] = useState<string | null>(null)
    const [rejectionReasons, setRejectionReasons] = useState<Record<string, string>>({})
    const [submittingId, setSubmittingId] = useState<string | null>(null)

    // Manual submission ID fallback
    const [manualId, setManualId] = useState('')
    const [manualReason, setManualReason] = useState('')
    const [isManualSubmitting, setIsManualSubmitting] = useState(false)

    const loadSubmissions = async () => {
        setIsLoading(true)
        setError('')
        try {
            const list = await getPendingShiftSubmissions()
            setSubmissions(list)
        } catch (err) {
            setError(getApiError(err, 'Failed to load pending shift submissions.'))
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        let ignore = false

        getPendingShiftSubmissions()
            .then((list) => {
                if (!ignore) setSubmissions(list)
            })
            .catch((err) => {
                if (!ignore) {
                    setError(getApiError(err, 'Failed to load pending shift submissions.'))
                }
            })
            .finally(() => {
                if (!ignore) setIsLoading(false)
            })

        return () => {
            ignore = true
        }
    }, [])

    const submitDecision = async (
        id: string,
        action: 'approve' | 'reject',
        reason: string,
        isManual = false
    ) => {
        setError('')
        setSuccessMessage('')

        if (!id.trim()) {
            setError('Submission ID is required.')
            return
        }
        if (action === 'reject' && !reason.trim()) {
            setError('Rejection reason is required when rejecting a shift submission.')
            return
        }

        if (isManual) {
            setIsManualSubmitting(true)
        } else {
            setSubmittingId(id)
        }

        try {
            await reviewShiftSubmission(
                id.trim(),
                action === 'approve'
                    ? { action: 'approve' }
                    : { action: 'reject', rejection_reason: reason.trim() }
            )
            setSubmissions((prev) => prev.filter((item) => getSubmissionId(item) !== id.trim()))
            setRejectingId(null)
            if (isManual) {
                setManualId('')
                setManualReason('')
            }
            setSuccessMessage(
                action === 'approve'
                    ? `Shift submission #${id} approved.`
                    : `Shift submission #${id} rejected.`
            )
        } catch (err) {
            setError(getApiError(err, `Failed to ${action} shift submission.`))
        } finally {
            setSubmittingId(null)
            setIsManualSubmitting(false)
        }
    }

    return (
        <div className="w-full p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
                        Shift Approval
                    </h1>
                    <p className="mt-1 text-xs text-[#6b7280]">
                        Review pending shift create, update, or delete requests from HR
                    </p>
                </div>

                <button
                    type="button"
                    onClick={loadSubmissions}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                >
                    <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                    {error}
                </div>
            )}

            {successMessage && (
                <div className="rounded-lg border border-[#058c59]/25 bg-[#e9f7f0] px-4 py-3 text-xs font-medium text-[#055e3c]">
                    {successMessage}
                </div>
            )}

            <div className="flex items-center justify-between rounded-xl border border-[#e5e7eb] bg-white p-5">
                <div>
                    <p className="text-xs font-medium text-[#6b7280]">Pending Shift Requests</p>
                    <p className="mt-1 text-2xl font-bold text-[#111827]">
                        {isLoading ? '...' : submissions.length}
                    </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e9f7f0] text-[#058c59]">
                    <Clock size={18} />
                </div>
            </div>

            {isLoading ? (
                <div className="rounded-xl border border-[#e5e7eb] bg-white px-6 py-10 text-center text-xs text-[#6b7280]">
                    Loading pending shift submissions...
                </div>
            ) : submissions.length === 0 ? (
                <div className="rounded-xl border border-[#e5e7eb] bg-white px-6 py-10 text-center text-xs text-[#6b7280]">
                    No pending shift submissions right now.
                </div>
            ) : (
                <div className="space-y-4">
                    {submissions.map((item, idx) => {
                        const subId = getSubmissionId(item)
                        const details = item.proposed_data ?? item.payload ?? item.data ?? item
                        const submitter = getSubmitterLabel(item)
                        const timestamp = item.submitted_at ?? item.created_at
                        const isBusy = submittingId === subId
                        const isRejectOpen = rejectingId === subId

                        return (
                            <div
                                key={subId || idx}
                                className="rounded-xl border border-[#e5e7eb] bg-white p-5 shadow-xs"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-4">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            {subId && (
                                                <span className="rounded-full bg-[#e9f7f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#058c59]">
                                                    Submission #{subId}
                                                </span>
                                            )}
                                            {item.action && (
                                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#374151]">
                                                    {item.action}
                                                </span>
                                            )}
                                            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                                                {item.status || 'pending'}
                                            </span>
                                        </div>

                                        <h2 className="mt-2 text-sm font-bold text-[#111827]">
                                            {details.name || `Shift #${item.shift_id ?? subId}`}
                                        </h2>

                                        {(submitter || timestamp) && (
                                            <p className="mt-0.5 text-xs text-[#6b7280]">
                                                {submitter ? `Submitted by ${submitter}` : ''}
                                                {submitter && timestamp ? ' · ' : ''}
                                                {timestamp ? new Date(timestamp).toLocaleString() : ''}
                                            </p>
                                        )}
                                    </div>

                                    {subId && (
                                        <div className="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setRejectingId(isRejectOpen ? null : subId)}
                                                disabled={isBusy}
                                                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                                            >
                                                <XCircle size={15} />
                                                Reject
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => submitDecision(subId, 'approve', '')}
                                                disabled={isBusy}
                                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#058c59] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#055e3c] disabled:opacity-60 cursor-pointer"
                                            >
                                                <CheckCircle2 size={15} />
                                                {isBusy ? 'Processing...' : 'Approve'}
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg bg-[#f9fafb] p-3.5 text-xs sm:grid-cols-3">
                                    <div>
                                        <span className="font-semibold text-[#6b7280]">Type: </span>
                                        <span className="capitalize text-[#111827]">
                                            {details.shift_type || '-'}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="font-semibold text-[#6b7280]">Timings: </span>
                                        <span className="text-[#111827]">
                                            {details.start_time && details.end_time
                                                ? `${details.start_time} – ${details.end_time}`
                                                : '-'}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="font-semibold text-[#6b7280]">Working Days: </span>
                                        <span className="capitalize text-[#111827]">
                                            {details.working_days?.map((d) => d.slice(0, 3)).join(', ') || '-'}
                                        </span>
                                    </div>
                                    {(details.start_date || details.end_date) && (
                                        <div className="sm:col-span-3">
                                            <span className="font-semibold text-[#6b7280]">Dates: </span>
                                            <span className="text-[#111827]">
                                                {details.start_date || '-'} to {details.end_date || '-'}
                                            </span>
                                        </div>
                                    )}
                                    {details.description && (
                                        <div className="sm:col-span-3">
                                            <span className="font-semibold text-[#6b7280]">Description: </span>
                                            <span className="text-[#111827]">{details.description}</span>
                                        </div>
                                    )}
                                </div>

                                {isRejectOpen && subId && (
                                    <div className="mt-4 rounded-lg border border-red-200 bg-red-50/50 p-4">
                                        <label className="block text-xs font-semibold text-[#111827]">
                                            Rejection Reason *
                                        </label>
                                        <textarea
                                            rows={2}
                                            value={rejectionReasons[subId] ?? ''}
                                            onChange={(e) =>
                                                setRejectionReasons((prev) => ({
                                                    ...prev,
                                                    [subId]: e.target.value,
                                                }))
                                            }
                                            placeholder="The requested shift timings are not suitable."
                                            className="mt-1.5 w-full rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs text-[#111827] outline-none focus:border-[#058c59]"
                                        />
                                        <div className="mt-3 flex justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setRejectingId(null)}
                                                className="rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-xs font-semibold text-[#6b7280] hover:bg-slate-50 cursor-pointer"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    submitDecision(subId, 'reject', rejectionReasons[subId] ?? '')
                                                }
                                                disabled={isBusy}
                                                className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                                            >
                                                {isBusy ? 'Rejecting...' : 'Confirm Reject'}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            )}

            <details className="rounded-xl border border-[#e5e7eb] bg-white p-5">
                <summary className="cursor-pointer text-xs font-semibold text-[#374151]">
                    Approve / Reject by Submission ID manually
                </summary>
                <div className="mt-4 space-y-3">
                    <div>
                        <label className="mb-1 block text-xs font-medium text-[#374151]">
                            Submission ID
                        </label>
                        <input
                            type="text"
                            value={manualId}
                            onChange={(e) => setManualId(e.target.value)}
                            placeholder="Enter submission ID (e.g. 1)"
                            className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-xs text-[#111827] outline-none focus:border-[#058c59]"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-medium text-[#374151]">
                            Rejection Reason (required only when rejecting)
                        </label>
                        <textarea
                            rows={2}
                            value={manualReason}
                            onChange={(e) => setManualReason(e.target.value)}
                            placeholder="The requested shift timings are not suitable."
                            className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-xs text-[#111827] outline-none focus:border-[#058c59]"
                        />
                    </div>
                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            disabled={isManualSubmitting}
                            onClick={() => submitDecision(manualId, 'reject', manualReason, true)}
                            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                        >
                            Reject Submission
                        </button>
                        <button
                            type="button"
                            disabled={isManualSubmitting}
                            onClick={() => submitDecision(manualId, 'approve', '', true)}
                            className="rounded-lg bg-[#058c59] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#04784c] disabled:opacity-60 cursor-pointer"
                        >
                            Approve Submission
                        </button>
                    </div>
                </div>
            </details>
        </div>
    )
}