import { useEffect, useState, type FormEvent } from 'react'
import { CalendarDays, Plus, RefreshCw, X } from 'lucide-react'
import { getApiError, getStoredRole } from '../services/api'
import {
    deleteHoliday,
    getHolidayById,
    getHolidays,
    getPendingHolidaySubmissions,
    submitHolidayUpdate,
    submitNewHoliday,
    type HolidayItem,
} from '../services/holidayService'
import { getShifts, type ShiftItem } from '../services/shiftService'
import HolidayApprovalPage from './HolidayApprovalPage'

type HolidayTabKey = 'holidays' | 'approvals'

interface HolidayFormState {
    name: string
    start_date: string
    end_date: string
    description: string
    shift_ids: number[]
}

const INITIAL_FORM: HolidayFormState = {
    name: '',
    start_date: '',
    end_date: '',
    description: '',
    shift_ids: [],
}

export default function HolidaysPage({
    initialTab = 'holidays',
}: {
    initialTab?: HolidayTabKey
}) {
    const role = getStoredRole()
    const isHr = role === 'hr'
    const isAdmin = role === 'admin'

    const [activeTab, setActiveTab] = useState<HolidayTabKey>(() =>
        isAdmin && initialTab === 'approvals' ? 'approvals' : 'holidays'
    )
    const [pendingCount, setPendingCount] = useState(0)

    const [holidays, setHolidays] = useState<HolidayItem[]>([])
    const [shifts, setShifts] = useState<ShiftItem[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')

    // View details modal
    const [viewedHoliday, setViewedHoliday] = useState<HolidayItem | null>(null)
    const [isViewLoading, setIsViewLoading] = useState(false)

    // Create / Update modal (HR only)
    const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null)
    const [editingHoliday, setEditingHoliday] = useState<HolidayItem | null>(null)
    const [form, setForm] = useState<HolidayFormState>(INITIAL_FORM)
    const [formError, setFormError] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [deletingId, setDeletingId] = useState<number | null>(null)

    const loadHolidays = async () => {
        setIsLoading(true)
        setError('')
        try {
            const [holidayList, shiftList] = await Promise.all([
                getHolidays(),
                getShifts(false).catch(() => []),
            ])
            setHolidays(holidayList)
            setShifts(shiftList)
        } catch (err) {
            setError(getApiError(err, 'Failed to load holidays.'))
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        let ignore = false

        Promise.all([
            getHolidays(),
            getShifts(false).catch(() => []),
            isAdmin ? getPendingHolidaySubmissions().catch(() => []) : Promise.resolve([]),
        ])
            .then(([holidayList, shiftList, pendingList]) => {
                if (ignore) return
                setHolidays(holidayList)
                setShifts(shiftList)
                if (isAdmin) {
                    setPendingCount(pendingList.length)
                }
            })
            .catch((err) => {
                if (!ignore) setError(getApiError(err, 'Failed to load holidays.'))
            })
            .finally(() => {
                if (!ignore) setIsLoading(false)
            })

        return () => {
            ignore = true
        }
    }, [isAdmin])

    const openViewModal = async (holiday: HolidayItem) => {
        setError('')
        setViewedHoliday(holiday)
        setIsViewLoading(true)
        try {
            const details = await getHolidayById(holiday.id)
            setViewedHoliday(details)
        } catch (err) {
            setError(getApiError(err, 'Failed to load holiday details.'))
        } finally {
            setIsViewLoading(false)
        }
    }

    const openCreateModal = () => {
        setFormError('')
        setEditingHoliday(null)
        setForm(INITIAL_FORM)
        setFormMode('create')
    }

    const openEditModal = (holiday: HolidayItem) => {
        setFormError('')
        setEditingHoliday(holiday)
        setForm({
            name: holiday.name,
            start_date: holiday.start_date,
            end_date: holiday.end_date,
            description: holiday.description ?? '',
            shift_ids: (holiday.shifts ?? []).map((s) => s.id),
        })
        setFormMode('edit')
    }

    const closeFormModal = () => {
        setFormMode(null)
        setEditingHoliday(null)
        setFormError('')
    }

    const toggleShift = (shiftId: number) => {
        setForm((prev) => ({
            ...prev,
            shift_ids: prev.shift_ids.includes(shiftId)
                ? prev.shift_ids.filter((id) => id !== shiftId)
                : [...prev.shift_ids, shiftId],
        }))
    }

    const handleSubmitForm = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setFormError('')
        setError('')
        setSuccessMessage('')

        if (!form.name.trim()) {
            setFormError('Holiday name is required.')
            return
        }
        if (!form.start_date || !form.end_date) {
            setFormError('Start date and end date are required.')
            return
        }
        if (form.end_date < form.start_date) {
            setFormError('End date cannot be before start date.')
            return
        }
        if (form.shift_ids.length === 0) {
            setFormError('Select at least one shift.')
            return
        }

        setIsSubmitting(true)
        try {
            if (formMode === 'edit' && editingHoliday) {
                const oldShiftIds = (editingHoliday.shifts ?? []).map((s) => s.id).sort()
                const newShiftIds = [...form.shift_ids].sort()

                const updatePayload: {
                    action: 'UPDATE'
                    holiday_id: number
                    name?: string
                    start_date?: string
                    end_date?: string
                    description?: string
                    shift_ids?: number[]
                } = {
                    action: 'UPDATE',
                    holiday_id: editingHoliday.id,
                }

                if (form.name.trim() !== editingHoliday.name) {
                    updatePayload.name = form.name.trim()
                }
                if (form.start_date !== editingHoliday.start_date) {
                    updatePayload.start_date = form.start_date
                }
                if (form.end_date !== editingHoliday.end_date) {
                    updatePayload.end_date = form.end_date
                }
                if (form.description.trim() !== (editingHoliday.description ?? '')) {
                    updatePayload.description = form.description.trim()
                }
                if (JSON.stringify(newShiftIds) !== JSON.stringify(oldShiftIds)) {
                    updatePayload.shift_ids = form.shift_ids
                }

                if (Object.keys(updatePayload).length <= 2) {
                    setFormError('Change at least one field before submitting an update.')
                    setIsSubmitting(false)
                    return
                }

                await submitHolidayUpdate(updatePayload)
                setSuccessMessage(
                    `Update request for "${editingHoliday.name}" submitted for Admin approval.`
                )
            } else {
                await submitNewHoliday({
                    name: form.name.trim(),
                    start_date: form.start_date,
                    end_date: form.end_date,
                    ...(form.description.trim()
                        ? { description: form.description.trim() }
                        : {}),
                    shift_ids: form.shift_ids,
                })
                setSuccessMessage(
                    `Holiday "${form.name.trim()}" submitted for Admin approval.`
                )
            }

            closeFormModal()
        } catch (err) {
            setFormError(getApiError(err, 'Failed to submit holiday request.'))
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleDeleteHoliday = async (holiday: HolidayItem) => {
        const confirmed = window.confirm(
            `Permanently delete "${holiday.name}"? This cannot be undone.`
        )
        if (!confirmed) return

        setError('')
        setSuccessMessage('')
        setDeletingId(holiday.id)
        try {
            await deleteHoliday(holiday.id)
            setHolidays((prev) => prev.filter((item) => item.id !== holiday.id))
            setSuccessMessage(`Holiday "${holiday.name}" permanently deleted.`)
        } catch (err) {
            setError(getApiError(err, 'Failed to delete holiday.'))
        } finally {
            setDeletingId(null)
        }
    }

    return (
        <div className="w-full p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
                        Holidays
                    </h1>
                    <p className="mt-1 text-xs text-[#6b7280]">
                        {isHr
                            ? 'View approved holidays or submit new and updated holidays for Admin approval'
                            : 'View or permanently delete approved organization holidays'}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    {activeTab === 'holidays' && (
                        <button
                            type="button"
                            onClick={loadHolidays}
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
                            Create Holiday
                        </button>
                    )}

                    {isAdmin && (
                        <div className="inline-flex rounded-lg border border-[#e5e7eb] bg-white p-1">
                            <button
                                type="button"
                                onClick={() => setActiveTab('holidays')}
                                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${activeTab === 'holidays'
                                    ? 'bg-[#e9f7f0] text-[#058c59]'
                                    : 'text-[#6b7280] hover:text-[#111827]'
                                    }`}
                            >
                                Holidays ({holidays.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('approvals')}
                                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${activeTab === 'approvals'
                                    ? 'bg-[#e9f7f0] text-[#058c59]'
                                    : 'text-[#6b7280] hover:text-[#111827]'
                                    }`}
                            >
                                Pending Approvals ({pendingCount})
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {isAdmin && activeTab === 'approvals' ? (
                <HolidayApprovalPage
                    embedded
                    onCountChange={setPendingCount}
                    onApproved={(msg) => {
                        setSuccessMessage(msg)
                        void loadHolidays()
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

            <div className="flex items-center justify-between rounded-xl border border-[#e5e7eb] bg-white p-5">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e9f7f0] text-[#058c59]">
                        <CalendarDays size={18} />
                    </div>
                    <div>
                        <p className="text-xs font-medium text-[#6b7280]">Total Holidays</p>
                        <p className="text-xl font-bold text-[#111827]">
                            {isLoading ? '...' : holidays.length}
                        </p>
                    </div>
                </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-white">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-[#f1f5f9] bg-[#f8fafc] text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
                                <th className="px-5 py-3">ID</th>
                                <th className="px-4 py-3">Holiday Name</th>
                                <th className="px-4 py-3">Dates</th>
                                <th className="px-4 py-3">Shifts</th>
                                <th className="px-5 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f1f5f9]">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-10 text-center text-xs text-[#6b7280]">
                                        Loading holidays...
                                    </td>
                                </tr>
                            ) : holidays.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-10 text-center text-xs text-[#6b7280]">
                                        No holidays found.
                                    </td>
                                </tr>
                            ) : (
                                holidays.map((holiday) => {
                                    const assignedShifts = holiday.shifts ?? []
                                    return (
                                        <tr key={holiday.id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-3.5 text-xs font-semibold text-[#6b7280]">
                                                #{holiday.id}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <p className="text-xs font-semibold text-[#111827]">
                                                    {holiday.name}
                                                </p>
                                                {holiday.description && (
                                                    <p className="text-[11px] text-[#6b7280]">
                                                        {holiday.description}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-[#374151]">
                                                {holiday.start_date === holiday.end_date
                                                    ? holiday.start_date
                                                    : `${holiday.start_date} to ${holiday.end_date}`}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="flex flex-wrap gap-1.5">
                                                    {assignedShifts.length === 0 ? (
                                                        <span className="text-xs text-[#6b7280]">-</span>
                                                    ) : (
                                                        assignedShifts.map((s) => (
                                                            <span
                                                                key={s.id}
                                                                className="rounded-full bg-[#e9f7f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#058c59]"
                                                            >
                                                                {s.name}
                                                            </span>
                                                        ))
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5 text-right">
                                                <div className="inline-flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => openViewModal(holiday)}
                                                        className="rounded-md border border-[#e5e7eb] bg-white px-2.5 py-1 text-[11px] font-medium text-[#374151] hover:bg-slate-50 cursor-pointer"
                                                    >
                                                        View
                                                    </button>
                                                    {isHr && (
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditModal(holiday)}
                                                            className="rounded-md bg-[#e9f7f0] px-2.5 py-1 text-[11px] font-semibold text-[#058c59] hover:bg-[#d7f0e3] cursor-pointer"
                                                        >
                                                            Edit
                                                        </button>
                                                    )}
                                                    {isAdmin && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteHoliday(holiday)}
                                                            disabled={deletingId === holiday.id}
                                                            className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                                                        >
                                                            {deletingId === holiday.id ? 'Deleting...' : 'Delete'}
                                                        </button>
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

            {/* View Holiday Details Modal */}
            {viewedHoliday && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-3">
                            <h2 className="text-base font-bold text-[#111827]">
                                Holiday Details
                            </h2>
                            <button
                                type="button"
                                onClick={() => setViewedHoliday(null)}
                                className="rounded-lg p-1 text-[#6b7280] hover:bg-slate-100 cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {isViewLoading ? (
                            <p className="py-8 text-center text-xs text-[#6b7280]">
                                Loading details...
                            </p>
                        ) : (
                            <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                                <div className="sm:col-span-2">
                                    <p className="text-[11px] font-semibold text-[#6b7280]">
                                        Holiday Name
                                    </p>
                                    <p className="mt-0.5 font-semibold text-[#111827]">
                                        {viewedHoliday.name}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold text-[#6b7280]">
                                        Start Date
                                    </p>
                                    <p className="mt-0.5 font-semibold text-[#111827]">
                                        {viewedHoliday.start_date}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold text-[#6b7280]">
                                        End Date
                                    </p>
                                    <p className="mt-0.5 font-semibold text-[#111827]">
                                        {viewedHoliday.end_date}
                                    </p>
                                </div>
                                <div className="sm:col-span-2">
                                    <p className="text-[11px] font-semibold text-[#6b7280]">
                                        Description
                                    </p>
                                    <p className="mt-0.5 font-medium text-[#111827]">
                                        {viewedHoliday.description || '-'}
                                    </p>
                                </div>
                                <div className="sm:col-span-2">
                                    <p className="text-[11px] font-semibold text-[#6b7280]">
                                        Assigned Shifts
                                    </p>
                                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                                        {(viewedHoliday.shifts ?? []).length === 0 ? (
                                            <span className="text-[#6b7280]">-</span>
                                        ) : (
                                            (viewedHoliday.shifts ?? []).map((s) => (
                                                <span
                                                    key={s.id}
                                                    className="rounded-full bg-[#e9f7f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#058c59]"
                                                >
                                                    {s.name}
                                                </span>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Create / Update Holiday Modal (HR only) */}
            {formMode && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-3">
                            <h2 className="text-base font-bold text-[#111827]">
                                {formMode === 'edit' ? 'Update Holiday Request' : 'Create Holiday Request'}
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
                            <div>
                                <label className="mb-1 block text-xs font-medium text-[#374151]">
                                    Holiday Name *
                                </label>
                                <input
                                    type="text"
                                    value={form.name}
                                    onChange={(e) =>
                                        setForm((p) => ({ ...p, name: e.target.value }))
                                    }
                                    placeholder="Republic Day"
                                    className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-[#374151]">
                                        Start Date *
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
                                        End Date *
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
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-medium text-[#374151]">
                                    Applicable Shifts * ({form.shift_ids.length} selected)
                                </label>
                                {shifts.length === 0 ? (
                                    <p className="text-xs text-[#6b7280]">No active shifts found.</p>
                                ) : (
                                    <div className="flex flex-wrap gap-2">
                                        {shifts.map((shift) => {
                                            const selected = form.shift_ids.includes(shift.id)
                                            return (
                                                <button
                                                    key={shift.id}
                                                    type="button"
                                                    onClick={() => toggleShift(shift.id)}
                                                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${selected
                                                        ? 'border-[#058c59] bg-[#e9f7f0] text-[#058c59]'
                                                        : 'border-[#e5e7eb] bg-white text-[#6b7280]'
                                                        }`}
                                                >
                                                    {shift.name}
                                                </button>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-[#374151]">
                                    Description (Optional)
                                </label>
                                <textarea
                                    rows={2}
                                    value={form.description}
                                    onChange={(e) =>
                                        setForm((p) => ({ ...p, description: e.target.value }))
                                    }
                                    placeholder="National holiday"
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