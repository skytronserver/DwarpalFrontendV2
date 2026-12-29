import { useEffect, useState } from 'react'
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react'
import { getApiError } from '../services/api'
import {
    getActiveDepartmentAuthorizations,
    getPendingDepartmentAuthorizationChanges,
    getPendingDepartmentAuthorizations,
    reviewDepartmentAuthorization,
    reviewDepartmentAuthorizationChange,
    type DepartmentAuthorization,
    type DepartmentAuthorizationChangeRequest,
    type EmployeeWithDepartmentAuthorizations,
} from '../services/departmentAuthorizationService'

export default function DepartmentAuthorizationApprovalPage() {
    const [tab, setTab] = useState<'authorizations' | 'changes' | 'active'>('authorizations')
    const [authorizations, setAuthorizations] = useState<DepartmentAuthorization[]>([])
    const [changes, setChanges] = useState<DepartmentAuthorizationChangeRequest[]>([])
    const [activeAuthorizations, setActiveAuthorizations] = useState<EmployeeWithDepartmentAuthorizations[]>([])
    const [loading, setLoading] = useState(true)
    const [busyId, setBusyId] = useState('')
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [rejectingId, setRejectingId] = useState('')
    const [rejectionReason, setRejectionReason] = useState('')

    const load = async () => {
        setLoading(true)
        setError('')
        try {
            const [pendingResult, changesResult, activeResult] = await Promise.allSettled([
                getPendingDepartmentAuthorizations(),
                getPendingDepartmentAuthorizationChanges(),
                getActiveDepartmentAuthorizations(),
            ])
            if (pendingResult.status === 'fulfilled') {
                setAuthorizations(pendingResult.value)
            }
            if (changesResult.status === 'fulfilled') {
                setChanges(changesResult.value)
            }
            if (activeResult.status === 'fulfilled') {
                setActiveAuthorizations(activeResult.value.results ?? [])
            }

            const failed = [pendingResult, changesResult, activeResult].find(
                (result) => result.status === 'rejected'
            )
            if (failed?.status === 'rejected') {
                setError(getApiError(failed.reason, 'Failed to load department authorization data.'))
            }
        } catch (err) {
            setError(getApiError(err, 'Failed to load department authorization requests.'))
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        void load()
    }, [])

    const reviewAuthorization = async (
        item: DepartmentAuthorization,
        action: 'approve' | 'reject'
    ) => {
        const id = item.authorization_id ?? item.id
        if (!id) {
            setError('Authorization ID is missing.')
            return
        }
        if (action === 'reject' && !rejectionReason.trim()) {
            setError('Rejection reason is required.')
            return
        }
        setBusyId(`authorization-${id}`)
        setError('')
        setSuccess('')
        try {
            await reviewDepartmentAuthorization(
                id,
                action === 'approve'
                    ? { action: 'approve' }
                    : { action: 'reject', rejection_reason: rejectionReason.trim() }
            )
            setAuthorizations((prev) =>
                prev.filter((authorization) =>
                    (authorization.authorization_id ?? authorization.id) !== id
                )
            )
            setRejectingId('')
            setRejectionReason('')
            setSuccess(`Department authorization #${id} ${action}d.`)
        } catch (err) {
            setError(getApiError(err, 'Failed to review department authorization.'))
        } finally {
            setBusyId('')
        }
    }

    const reviewChange = async (
        item: DepartmentAuthorizationChangeRequest,
        action: 'approve' | 'reject'
    ) => {
        const id = item.change_request_id ?? item.id
        if (!id) {
            setError('Change request ID is missing.')
            return
        }
        if (action === 'reject' && !rejectionReason.trim()) {
            setError('Rejection reason is required.')
            return
        }
        setBusyId(`change-${id}`)
        setError('')
        setSuccess('')
        try {
            await reviewDepartmentAuthorizationChange(
                id,
                action === 'approve'
                    ? { action: 'approve' }
                    : { action: 'reject', rejection_reason: rejectionReason.trim() }
            )
            setChanges((prev) =>
                prev.filter((change) => (change.change_request_id ?? change.id) !== id)
            )
            setRejectingId('')
            setRejectionReason('')
            setSuccess(`Department authorization change #${id} ${action}d.`)
        } catch (err) {
            setError(getApiError(err, 'Failed to review department authorization change.'))
        } finally {
            setBusyId('')
        }
    }

    const formatDate = (value?: string | null) =>
        value ? new Date(value).toLocaleString() : '-'

    return (
        <div className="w-full space-y-6 p-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-[22px] font-bold text-[#111827]">Department Authorization Approvals</h1>
                    <p className="mt-1 text-xs text-[#6b7280]">Review additional department access and change requests</p>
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
                    onClick={() => setTab('authorizations')}
                    className={`px-4 py-2 text-xs font-semibold ${tab === 'authorizations' ? 'border-b-2 border-[#058c59] text-[#058c59]' : 'text-[#6b7280]'}`}
                >
                    Authorizations ({authorizations.length})
                </button>
                <button
                    type="button"
                    onClick={() => setTab('changes')}
                    className={`px-4 py-2 text-xs font-semibold ${tab === 'changes' ? 'border-b-2 border-[#058c59] text-[#058c59]' : 'text-[#6b7280]'}`}
                >
                    Change Requests ({changes.length})
                </button>
                <button
                    type="button"
                    onClick={() => setTab('active')}
                    className={`px-4 py-2 text-xs font-semibold ${tab === 'active' ? 'border-b-2 border-[#058c59] text-[#058c59]' : 'text-[#6b7280]'}`}
                >
                    Active ({activeAuthorizations.reduce((total, employee) => total + employee.authorizations.length, 0)})
                </button>
            </div>

            {loading ? (
                <div className="rounded-xl border bg-white p-8 text-center text-xs text-[#6b7280]">Loading authorization requests...</div>
            ) : tab === 'authorizations' ? (
                authorizations.length === 0 ? (
                    <div className="rounded-xl border bg-white p-8 text-center text-xs text-[#6b7280]">No pending department authorizations.</div>
                ) : (
                    <div className="space-y-3">
                        {authorizations.map((item) => {
                            const id = item.authorization_id ?? item.id ?? 0
                            const rejectKey = `authorization-${id}`
                            return (
                                <div key={id} className="rounded-xl border border-[#e5e7eb] bg-white p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div>
                                            <h2 className="text-sm font-bold">{item.employee_name}</h2>
                                            <p className="mt-0.5 text-xs text-[#6b7280]">
                                                Authorization #{id} · {item.department_name}
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setRejectingId(rejectingId === rejectKey ? '' : rejectKey)
                                                    setRejectionReason('')
                                                }}
                                                disabled={busyId === rejectKey}
                                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
                                            >
                                                <XCircle size={14} /> Reject
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => reviewAuthorization(item, 'approve')}
                                                disabled={busyId === rejectKey}
                                                className="inline-flex items-center gap-1 rounded-lg bg-[#058c59] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                                            >
                                                <CheckCircle2 size={14} /> Approve
                                            </button>
                                        </div>
                                    </div>
                                    <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
                                        <p><b>Duration:</b> {item.duration}</p>
                                        <p><b>Start:</b> {item.start_at ? formatDate(item.start_at) : '-'}</p>
                                        <p><b>End:</b> {item.end_at ? formatDate(item.end_at) : '-'}</p>
                                        <p><b>Requested by:</b> {item.requested_by || '-'}</p>
                                        <p><b>Submitted:</b> {formatDate(item.created_at)}</p>
                                    </div>
                                    {rejectingId === rejectKey && (
                                        <div className="mt-3 flex gap-2">
                                            <input
                                                value={rejectionReason}
                                                onChange={(event) => setRejectionReason(event.target.value)}
                                                placeholder="Rejection reason"
                                                className="flex-1 rounded-lg border border-[#d1d5db] px-3 py-2 text-xs"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => reviewAuthorization(item, 'reject')}
                                                disabled={busyId === rejectKey}
                                                className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                                            >
                                                Confirm Reject
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                )
            ) : tab === 'active' ? (
                activeAuthorizations.length === 0 ? (
                    <div className="rounded-xl border bg-white p-8 text-center text-xs text-[#6b7280]">No active additional department authorizations.</div>
                ) : (
                    <div className="space-y-3">
                        {activeAuthorizations.map((employee) => (
                            <div key={employee.employee_id} className="rounded-xl border border-[#e5e7eb] bg-white p-5">
                                <h2 className="text-sm font-bold">{employee.employee_name}</h2>
                                <p className="mt-0.5 text-xs text-[#6b7280]">
                                    {employee.employee_code} · Primary Department: {employee.primary_department_name}
                                </p>
                                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                    {employee.authorizations.map((authorization) => (
                                        <div key={authorization.authorization_id} className="rounded-lg border border-[#e5e7eb] bg-[#f9fafb] p-3 text-xs">
                                            <p className="font-bold">{authorization.department_name}</p>
                                            <p className="mt-1 text-[#6b7280]">
                                                Authorization #{authorization.authorization_id} · {authorization.duration}
                                            </p>
                                            {authorization.duration === 'temporary' && authorization.start_at && authorization.end_at && (
                                                <p className="mt-1 text-[#6b7280]">
                                                    {formatDate(authorization.start_at)} – {formatDate(authorization.end_at)}
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )
            ) : changes.length === 0 ? (
                <div className="rounded-xl border bg-white p-8 text-center text-xs text-[#6b7280]">No pending department authorization changes.</div>
            ) : (
                <div className="space-y-3">
                    {changes.map((item) => {
                        const id = item.change_request_id ?? item.id ?? 0
                        const rejectKey = `change-${id}`
                        return (
                            <div key={id} className="rounded-xl border border-[#e5e7eb] bg-white p-5">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <h2 className="text-sm font-bold">{item.employee_name || `Employee #${item.employee_id}`}</h2>
                                        <p className="mt-0.5 text-xs text-[#6b7280]">
                                            Change #{id} · Authorization #{item.authorization_id} · {item.change_type}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setRejectingId(rejectingId === rejectKey ? '' : rejectKey)
                                                setRejectionReason('')
                                            }}
                                            disabled={busyId === rejectKey}
                                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
                                        >
                                            <XCircle size={14} /> Reject
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => reviewChange(item, 'approve')}
                                            disabled={busyId === rejectKey}
                                            className="inline-flex items-center gap-1 rounded-lg bg-[#058c59] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                                        >
                                            <CheckCircle2 size={14} /> Approve
                                        </button>
                                    </div>
                                </div>
                                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                                    <p><b>Department:</b> {item.department_name || '-'}</p>
                                    <p><b>Requested by:</b> {item.requested_by || '-'}</p>
                                    {item.change_type === 'update' && (
                                        <>
                                            <p><b>Current:</b> {item.current_duration || '-'} · {item.current_start_at ? formatDate(item.current_start_at) : 'No start'} – {item.current_end_at ? formatDate(item.current_end_at) : 'No end'}</p>
                                            <p><b>Proposed:</b> {item.proposed_duration || '-'} · {item.proposed_start_at ? formatDate(item.proposed_start_at) : 'No start'} – {item.proposed_end_at ? formatDate(item.proposed_end_at) : 'No end'}</p>
                                        </>
                                    )}
                                    <p className="sm:col-span-2"><b>Reason:</b> {item.reason}</p>
                                </div>
                                {rejectingId === rejectKey && (
                                    <div className="mt-3 flex gap-2">
                                        <input
                                            value={rejectionReason}
                                            onChange={(event) => setRejectionReason(event.target.value)}
                                            placeholder="Rejection reason"
                                            className="flex-1 rounded-lg border border-[#d1d5db] px-3 py-2 text-xs"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => reviewChange(item, 'reject')}
                                            disabled={busyId === rejectKey}
                                            className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                                        >
                                            Confirm Reject
                                        </button>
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
