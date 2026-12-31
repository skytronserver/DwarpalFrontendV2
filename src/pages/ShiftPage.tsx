import { useEffect, useState, type FormEvent } from 'react'
import { Clock, Plus, RefreshCw, X } from 'lucide-react'
import { getApiError, getStoredRole } from '../services/api'
import {
    getPendingShiftAssignmentSubmissions,
    getPendingShiftSubmissions,
    getPendingShiftUpdateRequests,
    getShiftById,
    getShiftEmployees,
    getShifts,
    submitShiftRequest,
    type ShiftAssignedEmployee,
    type ShiftItem,
    type ShiftType,
} from '../services/shiftService'
import ShiftApprovalPage from './ShiftApprovalPage'
import ShiftAssignmentApprovalPage from './ShiftAssignmentApprovalPage'

type ShiftTabKey = 'shifts' | 'shift-approvals' | 'assignment-approvals'

const WEEK_DAYS = [
    { value: 'monday', label: 'Mon' },
    { value: 'tuesday', label: 'Tue' },
    { value: 'wednesday', label: 'Wed' },
    { value: 'thursday', label: 'Thu' },
    { value: 'friday', label: 'Fri' },
    { value: 'saturday', label: 'Sat' },
    { value: 'sunday', label: 'Sun' },
]

function toApiTime(time: string): string {
    return time.length === 5 ? `${time}:00` : time
}

function toInputTime(time: string): string {
    return time ? time.slice(0, 5) : ''
}

interface ShiftFormState {
    name: string
    shift_type: ShiftType
    working_days: string[]
    start_time: string
    end_time: string
    description: string
    start_date: string
    end_date: string
}

const INITIAL_FORM: ShiftFormState = {
    name: '',
    shift_type: 'permanent',
    working_days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
    start_time: '09:00',
    end_time: '17:00',
    description: '',
    start_date: '',
    end_date: '',
}

export default function ShiftsPage({
    initialTab = 'shifts',
}: {
    initialTab?: ShiftTabKey
}) {
    const role = getStoredRole()
    const isHr = role === 'hr'
    const isAdmin = role === 'admin'

    const [activeTab, setActiveTab] = useState<ShiftTabKey>(() =>
        isAdmin ? initialTab : 'shifts'
    )
    const [shiftApprovalCount, setShiftApprovalCount] = useState(0)
    const [assignmentApprovalCount, setAssignmentApprovalCount] = useState(0)

    const [shifts, setShifts] = useState<ShiftItem[]>([])
    const [includeInactive, setIncludeInactive] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')

    // View details modal state
    const [viewedShift, setViewedShift] = useState<ShiftItem | null>(null)
    const [isViewLoading, setIsViewLoading] = useState(false)
    const [assignedEmployees, setAssignedEmployees] = useState<ShiftAssignedEmployee[]>([])

    // Create / Update form modal state (HR only)
    const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null)
    const [editingShift, setEditingShift] = useState<ShiftItem | null>(null)
    const [form, setForm] = useState<ShiftFormState>(INITIAL_FORM)
    const [formError, setFormError] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [deletingId, setDeletingId] = useState<number | null>(null)

    const loadShifts = async (withInactive = includeInactive) => {
        setIsLoading(true)
        setError('')
        try {
            const list = await getShifts(withInactive)
            setShifts(list)
        } catch (err) {
            setError(getApiError(err, 'Failed to load shifts.'))
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        let ignore = false

        Promise.all([
            getShifts(includeInactive),
            isAdmin ? getPendingShiftSubmissions().catch(() => []) : Promise.resolve([]),
            isAdmin
                ? getPendingShiftAssignmentSubmissions().catch(() => [])
                : Promise.resolve([]),
            isAdmin
                ? getPendingShiftUpdateRequests().catch(() => [])
                : Promise.resolve([]),
        ])
            .then(([list, shiftSubs, assignSubs, updateReqs]) => {
                if (ignore) return
                setShifts(list)
                if (isAdmin) {
                    setShiftApprovalCount(shiftSubs.length)
                    setAssignmentApprovalCount(assignSubs.length + updateReqs.length)
                }
            })
            .catch((err) => {
                if (!ignore) setError(getApiError(err, 'Failed to load shifts.'))
            })
            .finally(() => {
                if (!ignore) setIsLoading(false)
            })

        return () => {
            ignore = true
        }
    }, [includeInactive, isAdmin])

    const openViewModal = async (shift: ShiftItem) => {
        setError('')
        setViewedShift(shift)
        setAssignedEmployees([])
        setIsViewLoading(true)
        try {
            const [details, empList] = await Promise.all([
                getShiftById(shift.id),
                getShiftEmployees(shift.id).catch(() => []),
            ])
            setViewedShift(details)
            setAssignedEmployees(empList)
        } catch (err) {
            setError(getApiError(err, 'Failed to load shift details.'))
        } finally {
            setIsViewLoading(false)
        }
    }

    const openCreateModal = () => {
        setFormError('')
        setEditingShift(null)
        setForm(INITIAL_FORM)
        setFormMode('create')
    }

    const openEditModal = (shift: ShiftItem) => {
        setFormError('')
        setEditingShift(shift)
        setForm({
            name: shift.name,
            shift_type: shift.shift_type,
            working_days: shift.working_days ?? [],
            start_time: toInputTime(shift.start_time),
            end_time: toInputTime(shift.end_time),
            description: shift.description ?? '',
            start_date: shift.start_date ?? '',
            end_date: shift.end_date ?? '',
        })
        setFormMode('edit')
    }

    const closeFormModal = () => {
        setFormMode(null)
        setEditingShift(null)
        setFormError('')
    }

    const toggleDay = (day: string) => {
        setForm((prev) => {
            const exists = prev.working_days.includes(day)
            return {
                ...prev,
                working_days: exists
                    ? prev.working_days.filter((d) => d !== day)
                    : [...prev.working_days, day],
            }
        })
    }

    const handleSubmitForm = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setFormError('')
        setError('')
        setSuccessMessage('')

        if (!form.name.trim()) {
            setFormError('Shift name is required.')
            return
        }
        if (form.working_days.length === 0) {
            setFormError('Select at least one working day.')
            return
        }
        if (!form.start_time || !form.end_time) {
            setFormError('Start time and end time are required.')
            return
        }
        if (form.shift_type === 'temporary' && (!form.start_date || !form.end_date)) {
            setFormError('Start date and end date are required for a temporary shift.')
            return
        }

        setIsSubmitting(true)
        try {
            if (formMode === 'edit' && editingShift) {
                const updatePayload: {
                    action: 'update'
                    shift_id: number
                    name?: string
                    shift_type?: ShiftType
                    working_days?: string[]
                    start_time?: string
                    end_time?: string
                    description?: string
                    start_date?: string | null
                    end_date?: string | null
                } = {
                    action: 'update',
                    shift_id: editingShift.id,
                }

                if (form.name.trim() !== editingShift.name) {
                    updatePayload.name = form.name.trim()
                }
                if (form.shift_type !== editingShift.shift_type) {
                    updatePayload.shift_type = form.shift_type
                }
                if (
                    JSON.stringify(form.working_days) !==
                    JSON.stringify(editingShift.working_days ?? [])
                ) {
                    updatePayload.working_days = form.working_days
                }
                if (toApiTime(form.start_time) !== editingShift.start_time) {
                    updatePayload.start_time = toApiTime(form.start_time)
                }
                if (toApiTime(form.end_time) !== editingShift.end_time) {
                    updatePayload.end_time = toApiTime(form.end_time)
                }
                if (form.description.trim() !== (editingShift.description ?? '')) {
                    updatePayload.description = form.description.trim()
                }
                if (form.shift_type === 'temporary') {
                    if (form.start_date !== (editingShift.start_date ?? '')) {
                        updatePayload.start_date = form.start_date
                    }
                    if (form.end_date !== (editingShift.end_date ?? '')) {
                        updatePayload.end_date = form.end_date
                    }
                }

                if (Object.keys(updatePayload).length <= 2) {
                    setFormError('Change at least one field before submitting an update.')
                    setIsSubmitting(false)
                    return
                }

                await submitShiftRequest(updatePayload)
                setSuccessMessage(
                    `Update request for "${editingShift.name}" submitted for Admin approval.`
                )
            } else {
                await submitShiftRequest({
                    action: 'create',
                    name: form.name.trim(),
                    shift_type: form.shift_type,
                    working_days: form.working_days,
                    start_time: toApiTime(form.start_time),
                    end_time: toApiTime(form.end_time),
                    ...(form.description.trim()
                        ? { description: form.description.trim() }
                        : {}),
                    ...(form.shift_type === 'temporary'
                        ? { start_date: form.start_date, end_date: form.end_date }
                        : {}),
                })
                setSuccessMessage(
                    `Shift "${form.name.trim()}" submitted for Admin approval.`
                )
            }

            closeFormModal()
        } catch (err) {
            setFormError(getApiError(err, 'Failed to submit shift request.'))
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleDeleteRequest = async (shift: ShiftItem) => {
        const confirmed = window.confirm(
            `Submit a delete request for "${shift.name}"? It will be deactivated after Admin approval.`
        )
        if (!confirmed) return

        setError('')
        setSuccessMessage('')
        setDeletingId(shift.id)
        try {
            await submitShiftRequest({ action: 'delete', shift_id: shift.id })
            setSuccessMessage(
                `Delete request for "${shift.name}" submitted for Admin approval.`
            )
        } catch (err) {
            setError(getApiError(err, 'Failed to submit shift delete request.'))
        } finally {
            setDeletingId(null)
        }
    }

    return (
        <div className="w-full p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
                        Shifts
                    </h1>
                    <p className="mt-1 text-xs text-[#6b7280]">
                        {isHr
                            ? 'View active shifts or submit new, updated, or delete shift requests for Admin approval'
                            : 'View organization shift schedules'}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    {activeTab === 'shifts' && (
                        <button
                            type="button"
                            onClick={() => loadShifts(includeInactive)}
                            disabled={isLoading}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                            Refresh
                        </button>
                    )}

                    {isHr && (
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(5,140,89,0.4)] hover:bg-[#04784c] cursor-pointer"
                        >
                            <Plus size={15} />
                            Create Shift
                        </button>
                    )}

                    {isAdmin && (
                        <div className="inline-flex flex-wrap rounded-lg border border-[#e5e7eb] bg-white p-1">
                            <button
                                type="button"
                                onClick={() => setActiveTab('shifts')}
                                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${activeTab === 'shifts'
                                    ? 'bg-[#e9f7f0] text-[#058c59]'
                                    : 'text-[#6b7280] hover:text-[#111827]'
                                    }`}
                            >
                                Shifts ({shifts.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('shift-approvals')}
                                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${activeTab === 'shift-approvals'
                                    ? 'bg-[#e9f7f0] text-[#058c59]'
                                    : 'text-[#6b7280] hover:text-[#111827]'
                                    }`}
                            >
                                Shift Approvals ({shiftApprovalCount})
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('assignment-approvals')}
                                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${activeTab === 'assignment-approvals'
                                    ? 'bg-[#e9f7f0] text-[#058c59]'
                                    : 'text-[#6b7280] hover:text-[#111827]'
                                    }`}
                            >
                                Assignment Approvals ({assignmentApprovalCount})
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {isAdmin && activeTab === 'shift-approvals' ? (
                <ShiftApprovalPage
                    embedded
                    onCountChange={setShiftApprovalCount}
                    onApproved={(msg) => {
                        setSuccessMessage(msg)
                        void loadShifts(includeInactive)
                    }}
                />
            ) : isAdmin && activeTab === 'assignment-approvals' ? (
                <ShiftAssignmentApprovalPage
                    embedded
                    onCountChange={setAssignmentApprovalCount}
                    onApproved={(msg) => {
                        setSuccessMessage(msg)
                        void loadShifts(includeInactive)
                    }}
                />
            ) : (
                <>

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

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#e5e7eb] bg-white p-5">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e9f7f0] text-[#058c59]">
                        <Clock size={18} />
                    </div>
                    <div>
                        <p className="text-xs font-medium text-[#6b7280]">Total Shifts</p>
                        <p className="text-xl font-bold text-[#111827]">
                            {isLoading ? '...' : shifts.length}
                        </p>
                    </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#374151] cursor-pointer">
                    <input
                        type="checkbox"
                        checked={includeInactive}
                        onChange={(e) => setIncludeInactive(e.target.checked)}
                        className="h-4 w-4 rounded border-[#d1d5db] accent-[#058c59]"
                    />
                    Include inactive shifts
                </label>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-white">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-[#f1f5f9] bg-[#f8fafc] text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
                                <th className="px-5 py-3">ID</th>
                                <th className="px-4 py-3">Shift Name</th>
                                <th className="px-4 py-3">Type</th>
                                <th className="px-4 py-3">Timings</th>
                                <th className="px-4 py-3">Working Days</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-5 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f1f5f9]">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={7} className="px-5 py-10 text-center text-xs text-[#6b7280]">
                                        Loading shifts...
                                    </td>
                                </tr>
                            ) : shifts.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-5 py-10 text-center text-xs text-[#6b7280]">
                                        No shifts found.
                                    </td>
                                </tr>
                            ) : (
                                shifts.map((shift) => {
                                    const active = shift.is_active !== false
                                    return (
                                        <tr key={shift.id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-3.5 text-xs font-semibold text-[#6b7280]">
                                                #{shift.id}
                                            </td>
                                            <td className="px-4 py-3.5 text-xs font-semibold text-[#111827]">
                                                {shift.name}
                                            </td>
                                            <td className="px-4 py-3.5 text-xs capitalize text-[#374151]">
                                                {shift.shift_type}
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-[#374151]">
                                                {shift.start_time} – {shift.end_time}
                                            </td>
                                            <td className="px-4 py-3.5 text-xs capitalize text-[#6b7280]">
                                                {shift.working_days?.map((d) => d.slice(0, 3)).join(', ') || '-'}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <span
                                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${active
                                                        ? 'bg-[#e9f7f0] text-[#058c59]'
                                                        : 'bg-slate-100 text-[#6b7280]'
                                                        }`}
                                                >
                                                    {active ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3.5 text-right">
                                                <div className="inline-flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => openViewModal(shift)}
                                                        className="rounded-md border border-[#e5e7eb] bg-white px-2.5 py-1 text-[11px] font-medium text-[#374151] hover:bg-slate-50 cursor-pointer"
                                                    >
                                                        View
                                                    </button>
                                                    {isHr && active && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => openEditModal(shift)}
                                                                className="rounded-md bg-[#e9f7f0] px-2.5 py-1 text-[11px] font-semibold text-[#058c59] hover:bg-[#d7f0e3] cursor-pointer"
                                                            >
                                                                Edit
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteRequest(shift)}
                                                                disabled={deletingId === shift.id}
                                                                className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                                                            >
                                                                {deletingId === shift.id ? 'Submitting...' : 'Delete'}
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* View Shift Modal */}
            {viewedShift && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-3">
                            <h2 className="text-base font-bold text-[#111827]">Shift Details</h2>
                            <button
                                type="button"
                                onClick={() => setViewedShift(null)}
                                className="rounded-lg p-1 text-[#6b7280] hover:bg-slate-100 cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {isViewLoading ? (
                            <p className="py-8 text-center text-xs text-[#6b7280]">Loading details...</p>
                        ) : (
                            <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                                <div>
                                    <p className="text-[11px] font-semibold text-[#6b7280]">Shift Name</p>
                                    <p className="mt-0.5 font-semibold text-[#111827]">{viewedShift.name}</p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold text-[#6b7280]">Type</p>
                                    <p className="mt-0.5 font-semibold capitalize text-[#111827]">
                                        {viewedShift.shift_type}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold text-[#6b7280]">Start Time</p>
                                    <p className="mt-0.5 font-semibold text-[#111827]">{viewedShift.start_time}</p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold text-[#6b7280]">End Time</p>
                                    <p className="mt-0.5 font-semibold text-[#111827]">{viewedShift.end_time}</p>
                                </div>
                                {viewedShift.shift_type === 'temporary' && (
                                    <>
                                        <div>
                                            <p className="text-[11px] font-semibold text-[#6b7280]">Start Date</p>
                                            <p className="mt-0.5 font-semibold text-[#111827]">
                                                {viewedShift.start_date || '-'}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-[11px] font-semibold text-[#6b7280]">End Date</p>
                                            <p className="mt-0.5 font-semibold text-[#111827]">
                                                {viewedShift.end_date || '-'}
                                            </p>
                                        </div>
                                    </>
                                )}
                                <div className="sm:col-span-2">
                                    <p className="text-[11px] font-semibold text-[#6b7280]">Working Days</p>
                                    <p className="mt-0.5 font-semibold capitalize text-[#111827]">
                                        {viewedShift.working_days?.join(', ') || '-'}
                                    </p>
                                </div>
                                <div className="sm:col-span-2">
                                    <p className="text-[11px] font-semibold text-[#6b7280]">Description</p>
                                    <p className="mt-0.5 font-medium text-[#111827]">
                                        {viewedShift.description || '-'}
                                    </p>
                                </div>
                                <div className="sm:col-span-2 border-t border-[#f1f5f9] pt-4">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#6b7280]">
                                        Assigned Employees ({assignedEmployees.length})
                                    </p>
                                    {assignedEmployees.length === 0 ? (
                                        <p className="mt-1.5 text-xs text-[#6b7280]">
                                            No employees assigned to this shift yet.
                                        </p>
                                    ) : (
                                        <div className="mt-2 space-y-2">
                                            {assignedEmployees.map((emp) => {
                                                const empName =
                                                    emp.employee_name ||
                                                    [emp.first_name, emp.last_name].filter(Boolean).join(' ') ||
                                                    `Employee #${emp.id}`
                                                return (
                                                    <div
                                                        key={emp.id}
                                                        className="flex items-center justify-between rounded-lg border border-[#e5e7eb] bg-[#f8fafc] px-3 py-2"
                                                    >
                                                        <div>
                                                            <p className="font-semibold text-[#111827]">{empName}</p>
                                                            <p className="text-[11px] text-[#6b7280]">
                                                                {emp.email || emp.phone_number || `#${emp.id}`}
                                                            </p>
                                                        </div>
                                                        {emp.employee_code && (
                                                            <span className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-[#374151] border border-[#e5e7eb]">
                                                                {emp.employee_code}
                                                            </span>
                                                        )}
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Create / Edit Shift Request Modal (HR only) */}
            {formMode && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-3">
                            <h2 className="text-base font-bold text-[#111827]">
                                {formMode === 'edit' ? 'Submit Shift Update' : 'Create Shift Request'}
                            </h2>
                            <button
                                type="button"
                                onClick={closeFormModal}
                                className="rounded-lg p-1 text-[#6b7280] hover:bg-slate-100 cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmitForm} className="mt-4 space-y-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-[#374151]">
                                        Shift Name
                                    </label>
                                    <input
                                        type="text"
                                        value={form.name}
                                        onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                                        placeholder="Morning Shift"
                                        className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium text-[#374151]">
                                        Shift Type
                                    </label>
                                    <select
                                        value={form.shift_type}
                                        onChange={(e) =>
                                            setForm((p) => ({
                                                ...p,
                                                shift_type: e.target.value as ShiftType,
                                            }))
                                        }
                                        className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
                                    >
                                        <option value="permanent">Permanent</option>
                                        <option value="temporary">Temporary</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium text-[#374151]">
                                        Start Time
                                    </label>
                                    <input
                                        type="time"
                                        value={form.start_time}
                                        onChange={(e) =>
                                            setForm((p) => ({ ...p, start_time: e.target.value }))
                                        }
                                        className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium text-[#374151]">
                                        End Time
                                    </label>
                                    <input
                                        type="time"
                                        value={form.end_time}
                                        onChange={(e) =>
                                            setForm((p) => ({ ...p, end_time: e.target.value }))
                                        }
                                        className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
                                    />
                                </div>

                                {form.shift_type === 'temporary' && (
                                    <>
                                        <div>
                                            <label className="mb-1 block text-xs font-medium text-[#374151]">
                                                Start Date
                                            </label>
                                            <input
                                                type="date"
                                                value={form.start_date}
                                                onChange={(e) =>
                                                    setForm((p) => ({ ...p, start_date: e.target.value }))
                                                }
                                                className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs font-medium text-[#374151]">
                                                End Date
                                            </label>
                                            <input
                                                type="date"
                                                value={form.end_date}
                                                onChange={(e) =>
                                                    setForm((p) => ({ ...p, end_date: e.target.value }))
                                                }
                                                className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
                                            />
                                        </div>
                                    </>
                                )}
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-medium text-[#374151]">
                                    Working Days
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    {WEEK_DAYS.map((day) => {
                                        const selected = form.working_days.includes(day.value)
                                        return (
                                            <button
                                                key={day.value}
                                                type="button"
                                                onClick={() => toggleDay(day.value)}
                                                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${selected
                                                    ? 'border-[#058c59] bg-[#e9f7f0] text-[#058c59]'
                                                    : 'border-[#e5e7eb] bg-white text-[#6b7280]'
                                                    }`}
                                            >
                                                {day.label}
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-[#374151]">
                                    Description
                                </label>
                                <textarea
                                    rows={2}
                                    value={form.description}
                                    onChange={(e) =>
                                        setForm((p) => ({ ...p, description: e.target.value }))
                                    }
                                    placeholder="Regular morning working shift"
                                    className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
                                />
                            </div>

                            {formError && (
                                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
                                    {formError}
                                </p>
                            )}

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={closeFormModal}
                                    disabled={isSubmitting}
                                    className="rounded-lg border border-[#d1d5db] px-4 py-2 text-xs font-semibold text-[#374151] hover:bg-slate-50 cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="rounded-lg bg-[#058c59] px-5 py-2 text-xs font-semibold text-white hover:bg-[#04784c] disabled:opacity-70 cursor-pointer"
                                >
                                    {isSubmitting ? 'Submitting...' : 'Submit for Approval'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
                </>
            )}
        </div>
    )
}