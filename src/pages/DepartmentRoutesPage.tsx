import { useEffect, useState, type FormEvent } from 'react'
import { ArrowDown, ArrowUp, Plus, Route, Send, Trash2 } from 'lucide-react'
import { getApiError } from '../services/api'
import {
    createDepartmentRoute,
    getAccessPointsDropdown,
    getAvailableDepartments,
    submitDepartmentRoute,
    updateDepartmentRouteDraft,
    type AccessPointDropdownItem,
    type AvailableDepartmentItem,
    type DepartmentRouteItem,
} from '../services/techAdminService'

export const SAVED_ROUTES_KEY = 'dwarpal_department_routes'

function loadSavedRoutes(): DepartmentRouteItem[] {
    try {
        const raw = localStorage.getItem(SAVED_ROUTES_KEY)
        const parsed = raw ? JSON.parse(raw) : []
        return Array.isArray(parsed) ? parsed : []
    } catch {
        return []
    }
}

export default function DepartmentRoutesPage() {
    const [departments, setDepartments] = useState<AvailableDepartmentItem[]>([])
    const [accessPoints, setAccessPoints] = useState<AccessPointDropdownItem[]>([])
    const [routes, setRoutes] = useState<DepartmentRouteItem[]>(() => loadSavedRoutes())

    const [isLoadingOptions, setIsLoadingOptions] = useState(true)
    const [editingRouteId, setEditingRouteId] = useState<number | null>(null)
    const [departmentId, setDepartmentId] = useState('')
    const [departmentGateId, setDepartmentGateId] = useState('')
    const [selectedApIds, setSelectedApIds] = useState<number[]>([])
    const [selectedApToAdd, setSelectedApToAdd] = useState('')

    const [isSaving, setIsSaving] = useState(false)
    const [submittingRouteId, setSubmittingRouteId] = useState<number | null>(null)
    const [error, setError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')

    useEffect(() => {
        let ignore = false

        Promise.all([getAvailableDepartments(), getAccessPointsDropdown()])
            .then(([deptList, apList]) => {
                if (ignore) return
                setDepartments(deptList)
                setAccessPoints(apList)
            })
            .catch((err) => {
                if (!ignore) {
                    setError(
                        getApiError(err, 'Failed to load departments or access points.')
                    )
                }
            })
            .finally(() => {
                if (!ignore) setIsLoadingOptions(false)
            })

        return () => {
            ignore = true
        }
    }, [])

    const getApLabel = (id: number) => {
        const ap = accessPoints.find((item) => item.id === id)
        return ap ? `${ap.name} (#${ap.id})` : `Access Point #${id}`
    }

    const getDeptLabel = (dept?: number | { id: number; name: string }) => {
        if (!dept) return '-'
        if (typeof dept === 'object') return dept.name
        return (
            departments.find((d) => d.id === dept)?.name ?? `Department #${dept}`
        )
    }

    const appendAccessPoint = (id: number) => {
        if (!id || selectedApIds.includes(id)) return
        setSelectedApIds((prev) => [...prev, id])
    }

    const moveStep = (index: number, direction: -1 | 1) => {
        const target = index + direction
        if (target < 0 || target >= selectedApIds.length) return
        setSelectedApIds((prev) => {
            const next = [...prev]
                ;[next[index], next[target]] = [next[target], next[index]]
            return next
        })
    }

    const removeStep = (index: number) => {
        const removedId = selectedApIds[index]
        setSelectedApIds((prev) => prev.filter((_, i) => i !== index))
        if (removedId && String(removedId) === departmentGateId) {
            setDepartmentGateId('')
        }
    }

    const resetForm = () => {
        setEditingRouteId(null)
        setDepartmentId('')
        setDepartmentGateId('')
        setSelectedApIds([])
    }

    const handleEditDraft = (route: DepartmentRouteItem) => {
        const id = route.id ?? route.route_id
        if (!id) return
        setError('')
        setSuccessMessage('')
        setEditingRouteId(id)
        const rawDept = route.department
        const deptVal =
            typeof rawDept === 'object' && rawDept
                ? rawDept.id
                : (rawDept ?? route.department_id)
        setDepartmentId(deptVal ? String(deptVal) : '')
        setDepartmentGateId(
            route.department_gate_id ? String(route.department_gate_id) : ''
        )
        setSelectedApIds((route.access_points ?? []).map((ap) => ap.id))
    }

    const handleSaveDraft = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setError('')
        setSuccessMessage('')

        if (!editingRouteId && !departmentId.trim()) {
            setError('Please select a department.')
            return
        }

        const gateIdNum = departmentGateId ? Number(departmentGateId) : undefined

        setIsSaving(true)
        try {
            if (editingRouteId) {
                const updated = await updateDepartmentRouteDraft(editingRouteId, {
                    access_point_ids: selectedApIds,
                    ...(gateIdNum ? { department_gate_id: gateIdNum } : {}),
                })
                const nextList = routes.map((r) =>
                    (r.id ?? r.route_id) === editingRouteId ? updated : r
                )
                setRoutes(nextList)
                localStorage.setItem(SAVED_ROUTES_KEY, JSON.stringify(nextList))
                setSuccessMessage(`Draft Route #${editingRouteId} updated successfully.`)
            } else {
                const created = await createDepartmentRoute({
                    department_id: Number(departmentId),
                    access_point_ids: selectedApIds,
                    ...(gateIdNum ? { department_gate_id: gateIdNum } : {}),
                })
                const createdId = created.id ?? created.route_id
                const nextList = [
                    created,
                    ...routes.filter((r) => (r.id ?? r.route_id) !== createdId),
                ]
                setRoutes(nextList)
                localStorage.setItem(SAVED_ROUTES_KEY, JSON.stringify(nextList))
                setSuccessMessage(`Draft Route #${createdId ?? ''} created successfully.`)
            }
            resetForm()
        } catch (err) {
            setError(
                getApiError(
                    err,
                    editingRouteId
                        ? 'Failed to update draft route.'
                        : 'Failed to create department route.'
                )
            )
        } finally {
            setIsSaving(false)
        }
    }

    const handleSubmitRoute = async (routeId: number) => {
        setError('')
        setSuccessMessage('')
        setSubmittingRouteId(routeId)
        try {
            const submitted = await submitDepartmentRoute(routeId)
            const nextList = routes.map((r) =>
                (r.id ?? r.route_id) === routeId ? submitted : r
            )
            setRoutes(nextList)
            localStorage.setItem(SAVED_ROUTES_KEY, JSON.stringify(nextList))
            if (editingRouteId === routeId) resetForm()
            setSuccessMessage(`Route #${routeId} submitted for Admin approval.`)
        } catch (err) {
            setError(getApiError(err, 'Failed to submit route for approval.'))
        } finally {
            setSubmittingRouteId(null)
        }
    }

    return (
        <div className="w-full p-6 space-y-6">
            <div>
                <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
                    Department Routes
                </h1>
                <p className="mt-1 text-xs text-[#6b7280]">
                    Create draft routes by selecting a department and arranging access points in travel order
                </p>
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

            {/* 18B & 18C: Create / Update Draft Department Route */}
            <form
                onSubmit={handleSaveDraft}
                className="rounded-xl border border-[#e5e7eb] bg-white p-6 space-y-5"
            >
                <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-3">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#e9f7f0] text-[#058c59]">
                            <Route size={18} />
                        </div>
                        <div>
                            <h2 className="text-sm font-bold text-[#111827]">
                                {editingRouteId
                                    ? `Edit Draft Route #${editingRouteId}`
                                    : 'Create Draft Department Route'}
                            </h2>
                            <p className="text-[11px] text-[#6b7280]">
                                Pick a department and add access points in sequential order (1 → 2 → 3...)
                            </p>
                        </div>
                    </div>

                    {editingRouteId && (
                        <button
                            type="button"
                            onClick={resetForm}
                            className="rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-xs font-semibold text-[#6b7280] hover:bg-slate-50 cursor-pointer"
                        >
                            Cancel Edit
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-xs font-medium text-[#374151]">
                            Department *
                        </label>
                        <select
                            value={departmentId}
                            disabled={Boolean(editingRouteId) || isLoadingOptions}
                            onChange={(e) => setDepartmentId(e.target.value)}
                            className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59] disabled:bg-slate-50"
                        >
                            <option value="">
                                {isLoadingOptions
                                    ? 'Loading departments...'
                                    : departments.length === 0
                                        ? 'No departments available'
                                        : 'Select department'}
                            </option>
                            {departments.map((d) => (
                                <option key={d.id} value={d.id}>
                                    {d.name} (#{d.id})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-medium text-[#374151]">
                            Add Access Point *
                        </label>
                        <div className="flex gap-2">
                            <select
                                value={selectedApToAdd}
                                disabled={isLoadingOptions}
                                onChange={(e) => setSelectedApToAdd(e.target.value)}
                                className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
                            >
                                <option value="">
                                    {isLoadingOptions ? 'Loading access points...' : 'Select access point'}
                                </option>
                                {accessPoints.map((ap) => (
                                    <option
                                        key={ap.id}
                                        value={ap.id}
                                        disabled={selectedApIds.includes(ap.id)}
                                    >
                                        {ap.name} (#{ap.id})
                                    </option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={() => {
                                    const id = Number(selectedApToAdd)
                                    if (id > 0) {
                                        appendAccessPoint(id)
                                        setSelectedApToAdd('')
                                    }
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#058c59] px-3 py-2 text-xs font-semibold text-[#058c59] hover:bg-[#e9f7f0] cursor-pointer"
                            >
                                <Plus size={14} />
                                Add
                            </button>
                        </div>
                    </div>
                </div>

                {/* Ordered Route Sequence */}
                <div>
                    <p className="mb-2 text-xs font-semibold text-[#111827]">
                        Sequential Path ({selectedApIds.length} steps)
                    </p>
                    {selectedApIds.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-[#d1d5db] px-4 py-5 text-center text-xs text-[#6b7280]">
                            Add access points above to build the route sequence.
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {selectedApIds.map((apId, idx) => (
                                <div
                                    key={apId}
                                    className="flex items-center justify-between rounded-lg border border-[#e5e7eb] bg-[#f9fafb] px-3.5 py-2.5 text-xs"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#058c59] text-[11px] font-bold text-white">
                                            {idx + 1}
                                        </span>
                                        <span className="font-semibold text-[#111827]">
                                            {getApLabel(apId)}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            disabled={idx === 0}
                                            onClick={() => moveStep(idx, -1)}
                                            className="rounded border border-[#e5e7eb] bg-white p-1 text-[#374151] hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                                        >
                                            <ArrowUp size={13} />
                                        </button>
                                        <button
                                            type="button"
                                            disabled={idx === selectedApIds.length - 1}
                                            onClick={() => moveStep(idx, 1)}
                                            className="rounded border border-[#e5e7eb] bg-white p-1 text-[#374151] hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                                        >
                                            <ArrowDown size={13} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => removeStep(idx)}
                                            className="rounded border border-red-200 bg-red-50 p-1 text-red-700 hover:bg-red-100 cursor-pointer"
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Department Gate (Door) */}
                <div className="max-w-md">
                    <label className="mb-1 block text-xs font-medium text-[#374151]">
                        Department Gate (Door)
                    </label>
                    <select
                        value={departmentGateId}
                        disabled={isLoadingOptions}
                        onChange={(e) => setDepartmentGateId(e.target.value)}
                        className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
                    >
                        <option value="">Select department gate (required before submit)</option>
                        {(selectedApIds.length > 0
                            ? selectedApIds.map((id) => ({
                                id,
                                name:
                                    accessPoints.find((ap) => ap.id === id)?.name ??
                                    `Access Point #${id}`,
                            }))
                            : accessPoints
                        ).map((ap) => (
                            <option key={ap.id} value={ap.id}>
                                {ap.name} (#{ap.id})
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={isSaving}
                        className="rounded-lg bg-[#058c59] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(5,140,89,0.4)] hover:bg-[#04784c] disabled:opacity-70 cursor-pointer"
                    >
                        {isSaving
                            ? 'Saving...'
                            : editingRouteId
                                ? 'Update Draft Route'
                                : 'Create Draft Route'}
                    </button>
                </div>
            </form>

            {/* Created Draft Routes */}
            <div className="space-y-3">
                <h2 className="text-sm font-bold text-[#111827]">
                    Created Department Routes ({routes.length})
                </h2>

                {routes.length === 0 ? (
                    <div className="rounded-xl border border-[#e5e7eb] bg-white px-6 py-8 text-center text-xs text-[#6b7280]">
                        No routes created yet.
                    </div>
                ) : (
                    routes.map((route, idx) => {
                        const routeId = route.id ?? route.route_id
                        const status = (route.approval_status ?? 'draft').toLowerCase()
                        return (
                            <div
                                key={routeId ?? idx}
                                className="rounded-xl border border-[#e5e7eb] bg-white p-5 space-y-3"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            {routeId && (
                                                <span className="rounded-full bg-[#e9f7f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#058c59]">
                                                    Route #{routeId}
                                                </span>
                                            )}
                                            {route.version !== undefined && (
                                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#374151]">
                                                    v{route.version}
                                                </span>
                                            )}
                                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#374151]">
                                                {status}
                                            </span>
                                        </div>
                                        <h3 className="mt-1.5 text-sm font-bold text-[#111827]">
                                            {route.department_name ||
                                                getDeptLabel(route.department ?? route.department_id)}
                                        </h3>
                                        {route.department_gate_id && (
                                            <p className="mt-0.5 text-[11px] text-[#6b7280]">
                                                Department Gate: {getApLabel(route.department_gate_id)}
                                            </p>
                                        )}
                                    </div>

                                    {status === 'draft' && routeId && (
                                        <div className="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                disabled={submittingRouteId === routeId}
                                                onClick={() => handleEditDraft(route)}
                                                className="rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-xs font-semibold text-[#374151] hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                                            >
                                                Edit Order
                                            </button>
                                            <button
                                                type="button"
                                                disabled={submittingRouteId === routeId}
                                                onClick={() => handleSubmitRoute(routeId)}
                                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#058c59] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#04784c] disabled:opacity-60 cursor-pointer"
                                            >
                                                <Send size={13} />
                                                {submittingRouteId === routeId ? 'Submitting...' : 'Submit for Approval'}
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-[#f9fafb] p-3 text-xs">
                                    {(route.access_points ?? []).map((ap, stepIdx) => (
                                        <span
                                            key={`${ap.id}-${stepIdx}`}
                                            className="inline-flex items-center gap-1.5"
                                        >
                                            <span className="rounded-md border border-[#e5e7eb] bg-white px-2.5 py-1 font-medium text-[#111827]">
                                                {ap.sequence ?? stepIdx + 1}. {ap.name}
                                            </span>
                                            {stepIdx < route.access_points.length - 1 && (
                                                <span className="text-[#9ca3af]">→</span>
                                            )}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )
                    })
                )}
            </div>
        </div>
    )
}