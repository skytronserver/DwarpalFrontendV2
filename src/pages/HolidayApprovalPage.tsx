import { useEffect, useState } from 'react'
import { CalendarDays, CheckCircle2, RefreshCw, XCircle } from 'lucide-react'
import { getApiError } from '../services/api'
import {
    getPendingHolidaySubmissions,
    reviewHolidaySubmission,
    type PendingHolidaySubmission,
} from '../services/holidayService'
import { getShifts, type ShiftItem } from '../services/shiftService'

function getSubmissionId(item: PendingHolidaySubmission): string {
    const raw = item.submission_id ?? item.id
    return raw !== undefined && raw !== null ? String(raw) : ''
}

function getSubmitterLabel(item: PendingHolidaySubmission): string {
    const sub = item.submitted_by
    if (!sub) return ''
    if (typeof sub === 'string') return sub
    const fullName = [sub.first_name, sub.last_name].filter(Boolean).join(' ')
    return sub.name || fullName || sub.phone_number || ''
}

interface HolidayApprovalPageProps {
    embedded?: boolean
    onApproved?: (message: string) => void
    onCountChange?: (count: number) => void
}

export default function HolidayApprovalPage({
    embedded = false,
    onApproved,
    onCountChange,
}: HolidayApprovalPageProps) {
    const [submissions, setSubmissions] = useState<PendingHolidaySubmission[]>([])
    const [shifts, setShifts] = useState<ShiftItem[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')

    const [rejectingId, setRejectingId] = useState<string | null>(null)
    const [rejectionReasons, setRejectionReasons] = useState<Record<string, string>>({})
    const [submittingId, setSubmittingId] = useState<string | null>(null)

    const loadSubmissions = async () => {
        setIsLoading(true)
        setError('')
        try {
            const [list, shiftList] = await Promise.all([
                getPendingHolidaySubmissions(),
                getShifts(true).catch(() => []),
            ])
            setSubmissions(list)
            onCountChange?.(list.length)
            setShifts(shiftList)
        } catch (err) {
            setError(getApiError(err, 'Failed to load pending holiday submissions.'))
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        let ignore = false

        Promise.all([
            getPendingHolidaySubmissions(),
            getShifts(true).catch(() => []),
        ])
            .then(([list, shiftList]) => {
                if (ignore) return
                setSubmissions(list)
                onCountChange?.(list.length)
                setShifts(shiftList)
            })
            .catch((err) => {
                if (!ignore) {
                    setError(
                        getApiError(err, 'Failed to load pending holiday submissions.')
                    )
                }
            })
            .finally(() => {
                if (!ignore) setIsLoading(false)
            })

        return () => {
            ignore = true
        }
    }, [onCountChange])

    const resolveShiftNames = (shiftIds: number[]) =>
        shiftIds.map(
            (id) => shifts.find((s) => s.id === id)?.name ?? `Shift #${id}`
        )

    const submitDecision = async (
        id: string,
        action: 'approve' | 'reject',
        reason: string
    ) => {
        setError('')
        setSuccessMessage('')

        if (action === 'reject' && !reason.trim()) {
            setError('Rejection reason is required when rejecting a holiday submission.')
            return
        }

        setSubmittingId(id)
        try {
            await reviewHolidaySubmission(
                id,
                action === 'approve'
                    ? { action: 'approve' }
                    : { action: 'reject', rejection_reason: reason.trim() }
            )
            setSubmissions((prev) => {
                const next = prev.filter((item) => getSubmissionId(item) !== id)
                onCountChange?.(next.length)
                return next
            })
            setRejectingId(null)
            const msg =
                action === 'approve'
                    ? `Holiday submission #${id} approved.`
                    : `Holiday submission #${id} rejected.`
            setSuccessMessage(msg)
            if (action === 'approve') {
                onApproved?.(msg)
            }
        } catch (err) {
            setError(getApiError(err, `Failed to ${action} holiday submission.`))
        } finally {
            setSubmittingId(null)
        }
    }

    return (
        <div className={embedded ? 'w-full space-y-5' : 'w-full p-6 space-y-6'}>
            {embedded ? (
                <div className="flex justify-end">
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
            ) : (
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
                            Holiday Approval
                        </h1>
                        <p className="mt-1 text-xs text-[#6b7280]">
                            Review pending holiday creation and update requests from HR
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
            )}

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
                    <p className="text-xs font-medium text-[#6b7280]">
                        Pending Holiday Submissions
                    </p>
                    <p className="mt-1 text-2xl font-bold text-[#111827]">
                        {isLoading ? '...' : submissions.length}
                    </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e9f7f0] text-[#058c59]">
                    <CalendarDays size={18} />
                </div>
            </div>

            {isLoading ? (
                <div className="rounded-xl border border-[#e5e7eb] bg-white px-6 py-10 text-center text-xs text-[#6b7280]">
                    Loading pending holiday submissions...
                </div>
            ) : submissions.length === 0 ? (
                <div className="rounded-xl border border-[#e5e7eb] bg-white px-6 py-10 text-center text-xs text-[#6b7280]">
                    No pending holiday submissions right now.
                </div>
            ) : (
                <div className="space-y-4">
                    {submissions.map((item, idx) => {
                        const subId = getSubmissionId(item)
                        const data = item.proposed_data ?? {}
                        const submitter = getSubmitterLabel(item)
                        const timestamp = item.submitted_at ?? item.created_at
                        const shiftIds = data.shift_ids ?? []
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
                                            {data.name || `Holiday #${item.holiday_id ?? subId}`}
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

                                <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg bg-[#f9fafb] p-3.5 text-xs sm:grid-cols-2">
                                    <div>
                                        <span className="font-semibold text-[#6b7280]">Dates: </span>
                                        <span className="text-[#111827]">
                                            {data.start_date && data.end_date
                                                ? data.start_date === data.end_date
                                                    ? data.start_date
                                                    : `${data.start_date} to ${data.end_date}`
                                                : '-'}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="font-semibold text-[#6b7280]">Shifts: </span>
                                        <span className="text-[#111827]">
                                            {shiftIds.length > 0
                                                ? resolveShiftNames(shiftIds).join(', ')
                                                : '-'}
                                        </span>
                                    </div>
                                    {data.description && (
                                        <div className="sm:col-span-2">
                                            <span className="font-semibold text-[#6b7280]">
                                                Description:{' '}
                                            </span>
                                            <span className="text-[#111827]">{data.description}</span>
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
                                            placeholder="The submitted holiday dates are incorrect."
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
                                                    submitDecision(
                                                        subId,
                                                        'reject',
                                                        rejectionReasons[subId] ?? ''
                                                    )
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
        </div>
    )
}