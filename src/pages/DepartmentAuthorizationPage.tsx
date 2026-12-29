import { useEffect, useState, type FormEvent } from 'react'
import { Building2, Plus, RefreshCw, X } from 'lucide-react'
import { getApiError } from '../services/api'
import { getDepartmentsStructure, type DepartmentItem } from '../services/departmentService'
import { getEmployees, type EmployeeRecord } from '../services/employeeService'
import {
    createDepartmentAuthorizations,
    getActiveDepartmentAuthorizations,
    submitDepartmentAuthorizationChange,
    type AuthorizationDuration,
    type DepartmentAuthorizationCreateItem,
    type EmployeeWithDepartmentAuthorizations,
} from '../services/departmentAuthorizationService'

interface AuthorizationDraft {
    employee_id: string
    department_id: string
    duration: AuthorizationDuration
    start_at: string
    end_at: string
}

const INITIAL_AUTHORIZATION: AuthorizationDraft = {
    employee_id: '',
    department_id: '',
    duration: 'permanent',
    start_at: '',
    end_at: '',
}

export default function DepartmentAuthorizationPage() {
    const [tab, setTab] = useState<'create' | 'change' | 'active'>('create')
    const [employees, setEmployees] = useState<EmployeeRecord[]>([])
    const [departments, setDepartments] = useState<DepartmentItem[]>([])
    const [activeAuthorizations, setActiveAuthorizations] = useState<EmployeeWithDepartmentAuthorizations[]>([])
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const [drafts, setDrafts] = useState<AuthorizationDraft[]>([INITIAL_AUTHORIZATION])
    const [authorizationId, setAuthorizationId] = useState('')
    const [changeType, setChangeType] = useState<'update' | 'cancel'>('update')
    const [proposedDuration, setProposedDuration] = useState<AuthorizationDuration>('permanent')
    const [proposedStartAt, setProposedStartAt] = useState('')
    const [proposedEndAt, setProposedEndAt] = useState('')
    const [changeReason, setChangeReason] = useState('')

    const load = async () => {
        setLoading(true)
        setError('')
        try {
            const [employeeResult, structureResult, activeResult] = await Promise.allSettled([
                getEmployees(),
                getDepartmentsStructure(),
                getActiveDepartmentAuthorizations(),
            ])
            if (employeeResult.status === 'fulfilled') {
                setEmployees(employeeResult.value)
            }
            if (structureResult.status === 'fulfilled') {
                setDepartments(structureResult.value.departments ?? [])
            }
            if (activeResult.status === 'fulfilled') {
                setActiveAuthorizations(activeResult.value.results ?? [])
            }

            const failed = [employeeResult, structureResult, activeResult].find(
                (result) => result.status === 'rejected'
            )
            if (failed?.status === 'rejected') {
                setError(getApiError(failed.reason, 'Failed to load authorization data.'))
            }
        } catch (err) {
            setError(getApiError(err, 'Failed to load employees or departments.'))
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        void load()
    }, [])

    const updateDraft = (index: number, field: keyof AuthorizationDraft, value: string) => {
        setDrafts((prev) =>
            prev.map((draft, draftIndex) =>
                draftIndex === index ? { ...draft, [field]: value } : draft
            )
        )
    }

    const employeeDepartmentId = (employee: EmployeeRecord) => {
        if (typeof employee.department === 'object') return employee.department.id
        if (typeof employee.department === 'number') return employee.department
        const match = departments.find((department) => department.key === employee.department)
        return match?.id
    }

    const submitAuthorizations = async (event: FormEvent) => {
        event.preventDefault()
        setError('')
        setSuccess('')

        const authorizations: DepartmentAuthorizationCreateItem[] = []
        for (const draft of drafts) {
            if (!draft.employee_id || !draft.department_id) {
                setError('Select an employee and department for every authorization.')
                return
            }
            const employee = employees.find((item) => item.id === Number(draft.employee_id))
            if (employee && employeeDepartmentId(employee) === Number(draft.department_id)) {
                setError('An employee primary department cannot be requested as an additional department.')
                return
            }
            if (draft.duration === 'temporary') {
                if (!draft.start_at || !draft.end_at) {
                    setError('Start and end dates are required for temporary authorizations.')
                    return
                }
                if (draft.end_at <= draft.start_at) {
                    setError('Temporary authorization end time must be after its start time.')
                    return
                }
                authorizations.push({
                    employee_id: Number(draft.employee_id),
                    department_id: Number(draft.department_id),
                    duration: 'temporary',
                    start_at: new Date(draft.start_at).toISOString(),
                    end_at: new Date(draft.end_at).toISOString(),
                })
            } else {
                authorizations.push({
                    employee_id: Number(draft.employee_id),
                    department_id: Number(draft.department_id),
                    duration: 'permanent',
                })
            }
        }

        setSubmitting(true)
        try {
            await createDepartmentAuthorizations({ authorizations })
            setDrafts([INITIAL_AUTHORIZATION])
            setSuccess(`${authorizations.length} department authorization request(s) submitted for Admin approval.`)
        } catch (err) {
            setError(getApiError(err, 'Failed to submit department authorizations.'))
        } finally {
            setSubmitting(false)
        }
    }

    const submitChange = async (event: FormEvent) => {
        event.preventDefault()
        setError('')
        setSuccess('')

        if (!authorizationId) {
            setError('Select an active authorization.')
            return
        }
        if (!changeReason.trim()) {
            setError('A reason is required.')
            return
        }
        if (changeType === 'update' && proposedDuration === 'temporary') {
            if (!proposedStartAt || !proposedEndAt) {
                setError('Start and end dates are required for a temporary update.')
                return
            }
            if (proposedEndAt <= proposedStartAt) {
                setError('Temporary authorization end time must be after its start time.')
                return
            }
        }

        setSubmitting(true)
        try {
            if (changeType === 'cancel') {
                await submitDepartmentAuthorizationChange({
                    authorization_id: Number(authorizationId),
                    change_type: 'cancel',
                    reason: changeReason.trim(),
                })
            } else if (proposedDuration === 'temporary') {
                await submitDepartmentAuthorizationChange({
                    authorization_id: Number(authorizationId),
                    change_type: 'update',
                    proposed_duration: 'temporary',
                    proposed_start_at: new Date(proposedStartAt).toISOString(),
                    proposed_end_at: new Date(proposedEndAt).toISOString(),
                    reason: changeReason.trim(),
                })
            } else {
                await submitDepartmentAuthorizationChange({
                    authorization_id: Number(authorizationId),
                    change_type: 'update',
                    proposed_duration: 'permanent',
                    reason: changeReason.trim(),
                })
            }
            await load()
            setAuthorizationId('')
            setChangeReason('')
            setProposedStartAt('')
            setProposedEndAt('')
            setProposedDuration('permanent')
            setChangeType('update')
            setSuccess('Department authorization change request submitted for Admin approval.')
        } catch (err) {
            setError(getApiError(err, 'Failed to submit authorization change request.'))
        } finally {
            setSubmitting(false)
        }
    }

    const getEmployeeName = (employee: EmployeeRecord) =>
        employee.employee_name ||
        [employee.first_name, employee.last_name].filter(Boolean).join(' ') ||
        employee.full_name ||
        employee.name ||
        `Employee #${employee.id}`

    return (
        <div className="w-full space-y-6 p-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-[22px] font-bold text-[#111827]">Department Authorizations</h1>
                    <p className="mt-1 text-xs text-[#6b7280]">
                        Request additional employee department access
                    </p>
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
                {([
                    ['create', 'New Authorization'],
                    ['active', 'Active Authorizations'],
                    ['change', 'Update or Cancel'],
                ] as const).map(([key, label]) => (
                    <button
                        key={key}
                        type="button"
                        onClick={() => setTab(key)}
                        className={`px-4 py-2 text-xs font-semibold ${tab === key ? 'border-b-2 border-[#058c59] text-[#058c59]' : 'text-[#6b7280]'}`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {tab === 'create' ? (
                <form onSubmit={submitAuthorizations} className="space-y-4 rounded-xl border border-[#e5e7eb] bg-white p-5">
                    <h2 className="flex items-center gap-2 text-sm font-bold"><Building2 size={17} /> Request Additional Department Access</h2>
                    {drafts.map((draft, index) => (
                        <div key={index} className="relative grid gap-3 rounded-lg border border-[#e5e7eb] bg-[#f9fafb] p-4 sm:grid-cols-2 lg:grid-cols-4">
                            {drafts.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() => setDrafts((prev) => prev.filter((_, draftIndex) => draftIndex !== index))}
                                    aria-label="Remove authorization"
                                    className="absolute right-2 top-2 rounded p-1 text-[#6b7280] hover:bg-slate-200"
                                >
                                    <X size={14} />
                                </button>
                            )}
                            <label className="text-xs font-semibold text-[#374151]">
                                Employee
                                <select
                                    required
                                    value={draft.employee_id}
                                    onChange={(event) => updateDraft(index, 'employee_id', event.target.value)}
                                    className="mt-1 w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm"
                                >
                                    <option value="">Select employee</option>
                                    {employees.map((employee) => (
                                        <option key={employee.id} value={employee.id}>
                                            {getEmployeeName(employee)} ({employee.employee_code || employee.code || `#${employee.id}`})
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="text-xs font-semibold text-[#374151]">
                                Additional department
                                <select
                                    required
                                    value={draft.department_id}
                                    onChange={(event) => updateDraft(index, 'department_id', event.target.value)}
                                    className="mt-1 w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm"
                                >
                                    <option value="">Select department</option>
                                    {departments.map((department) => {
                                        const employee = employees.find((item) => item.id === Number(draft.employee_id))
                                        const isPrimary = employee && employeeDepartmentId(employee) === department.id
                                        return (
                                            <option key={department.id ?? department.key} value={department.id} disabled={isPrimary}>
                                                {department.name}{isPrimary ? ' (primary department)' : ''}
                                            </option>
                                        )
                                    })}
                                </select>
                            </label>
                            <label className="text-xs font-semibold text-[#374151]">
                                Duration
                                <select
                                    value={draft.duration}
                                    onChange={(event) => updateDraft(index, 'duration', event.target.value)}
                                    className="mt-1 w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm"
                                >
                                    <option value="permanent">Permanent</option>
                                    <option value="temporary">Temporary</option>
                                </select>
                            </label>
                            {draft.duration === 'temporary' && (
                                <>
                                    <label className="text-xs font-semibold text-[#374151]">
                                        Start at
                                        <input
                                            required
                                            type="datetime-local"
                                            value={draft.start_at}
                                            onChange={(event) => updateDraft(index, 'start_at', event.target.value)}
                                            className="mt-1 w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm"
                                        />
                                    </label>
                                    <label className="text-xs font-semibold text-[#374151]">
                                        End at
                                        <input
                                            required
                                            type="datetime-local"
                                            value={draft.end_at}
                                            onChange={(event) => updateDraft(index, 'end_at', event.target.value)}
                                            className="mt-1 w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm"
                                        />
                                    </label>
                                </>
                            )}
                        </div>
                    ))}
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => setDrafts((prev) => [...prev, INITIAL_AUTHORIZATION])}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-xs font-semibold"
                        >
                            <Plus size={14} /> Add Another
                        </button>
                        <button
                            type="submit"
                            disabled={submitting || loading}
                            className="rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                        >
                            {submitting ? 'Submitting...' : 'Submit Authorizations'}
                        </button>
                    </div>
                </form>
            ) : tab === 'active' ? (
                loading ? (
                    <div className="rounded-xl border bg-white p-8 text-center text-xs text-[#6b7280]">Loading active authorizations...</div>
                ) : activeAuthorizations.length === 0 ? (
                    <div className="rounded-xl border bg-white p-8 text-center text-xs text-[#6b7280]">No active additional department authorizations.</div>
                ) : (
                    <div className="space-y-3">
                        {activeAuthorizations.map((employee) => (
                            <div key={employee.employee_id} className="rounded-xl border border-[#e5e7eb] bg-white p-5">
                                <div>
                                    <h2 className="text-sm font-bold text-[#111827]">{employee.employee_name}</h2>
                                    <p className="mt-0.5 text-xs text-[#6b7280]">
                                        {employee.employee_code} · Primary Department: {employee.primary_department_name}
                                    </p>
                                </div>
                                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                    {employee.authorizations.map((authorization) => (
                                        <div key={authorization.authorization_id} className="rounded-lg border border-[#e5e7eb] bg-[#f9fafb] p-3 text-xs">
                                            <p className="font-bold text-[#111827]">{authorization.department_name}</p>
                                            <p className="mt-1 text-[#6b7280]">
                                                {authorization.duration}
                                                {authorization.duration === 'temporary' && authorization.start_at && authorization.end_at
                                                    ? ` · ${new Date(authorization.start_at).toLocaleString()} – ${new Date(authorization.end_at).toLocaleString()}`
                                                    : ''}
                                            </p>
                                            <p className="mt-1 font-semibold text-[#058c59]">Authorization #{authorization.authorization_id}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )
            ) : (
                <form onSubmit={submitChange} className="rounded-xl border border-[#e5e7eb] bg-white p-5">
                    <h2 className="mb-4 text-sm font-bold">Submit Authorization Change Request</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <label className="text-xs font-semibold text-[#374151] sm:col-span-2">
                            Active authorization
                            <select
                                required
                                value={authorizationId}
                                onChange={(event) => setAuthorizationId(event.target.value)}
                                className="mt-1 w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm"
                            >
                                <option value="">Select authorization</option>
                                {activeAuthorizations.flatMap((employee) =>
                                    employee.authorizations.map((authorization) => (
                                        <option key={authorization.authorization_id} value={authorization.authorization_id}>
                                            #{authorization.authorization_id} · {employee.employee_name} · {authorization.department_name}
                                        </option>
                                    ))
                                )}
                            </select>
                        </label>
                        <label className="text-xs font-semibold text-[#374151]">
                            Change type
                            <select
                                value={changeType}
                                onChange={(event) => setChangeType(event.target.value as 'update' | 'cancel')}
                                className="mt-1 w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm"
                            >
                                <option value="update">Update</option>
                                <option value="cancel">Cancel</option>
                            </select>
                        </label>
                        {changeType === 'update' && (
                            <label className="text-xs font-semibold text-[#374151]">
                                Proposed duration
                                <select
                                    value={proposedDuration}
                                    onChange={(event) => setProposedDuration(event.target.value as AuthorizationDuration)}
                                    className="mt-1 w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm"
                                >
                                    <option value="permanent">Permanent</option>
                                    <option value="temporary">Temporary</option>
                                </select>
                            </label>
                        )}
                        {changeType === 'update' && proposedDuration === 'temporary' && (
                            <>
                                <label className="text-xs font-semibold text-[#374151]">
                                    Proposed start at
                                    <input
                                        required
                                        type="datetime-local"
                                        value={proposedStartAt}
                                        onChange={(event) => setProposedStartAt(event.target.value)}
                                        className="mt-1 w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm"
                                    />
                                </label>
                                <label className="text-xs font-semibold text-[#374151]">
                                    Proposed end at
                                    <input
                                        required
                                        type="datetime-local"
                                        value={proposedEndAt}
                                        onChange={(event) => setProposedEndAt(event.target.value)}
                                        className="mt-1 w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm"
                                    />
                                </label>
                            </>
                        )}
                        <label className="text-xs font-semibold text-[#374151] sm:col-span-2">
                            Reason
                            <textarea
                                required
                                rows={3}
                                value={changeReason}
                                onChange={(event) => setChangeReason(event.target.value)}
                                className="mt-1 w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm"
                            />
                        </label>
                    </div>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="mt-4 rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                    >
                        {submitting ? 'Submitting...' : 'Submit Change Request'}
                    </button>
                </form>
            )}
        </div>
    )
}
