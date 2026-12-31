import { useEffect, useState } from 'react'
import { Plus, Search, Users, X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { EmployeeAvatar } from '../components/EmployeeAvatar'
import { ProtectedFileLink } from '../components/ProtectedFileLink'
import { Tabs } from '../components/ui'
import { EmployeeForm } from '../components/EmployeeForm'
import { getApiError, getStoredRole } from '../services/api'
import {
    getDepartmentsStructure,
    type DepartmentItem,
    type DesignationItem,
    type SectionItem,
} from '../services/departmentService'
import {
    getEmployeeById,
    getEmployees,
    getEmployeeUpdateRequests,
    getPendingEmployees,
    softDeleteEmployee,
    type EmployeeRecord,
} from '../services/employeeService'
import EmployeeApprovalPage from './EmployeeApprovalPage'
import { EmployeeEditRequests } from '../components/EmployeeEditRequests'

type ModalMode = 'view' | 'edit' | null
type TabKey = 'directory' | 'approvals' | 'edits'

function getRelationName(
    value: number | string | { id: number; name: string } | null | undefined,
    fallbackList: { id?: number; name: string }[]
): string {
    if (!value) return '-'
    if (typeof value === 'string') return value
    if (typeof value === 'object') return value.name
    return fallbackList.find((item) => item.id === value)?.name ?? `#${value}`
}

function getEmployeeDisplay(emp: EmployeeRecord) {
    const first = emp.first_name ?? emp.user?.first_name ?? ''
    const last = emp.last_name ?? emp.user?.last_name ?? ''
    const fullName =
        emp.employee_name ||
        [first, last].filter(Boolean).join(' ') ||
        emp.full_name ||
        emp.name ||
        `Employee #${emp.id}`
    const initials = fullName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('')
    const code = emp.employee_code || emp.code || ''
    return { code, fullName, initials: initials || 'EM' }
}

export default function EmployeesPage({
    initialTab = 'directory',
}: {
    initialTab?: TabKey
}) {
    const navigate = useNavigate()
    const location = useLocation()
    const isHr = getStoredRole() === 'hr'
    const isAdmin = getStoredRole() === 'admin'
    const routeMessage =
        (location.state as { message?: string } | null)?.message ?? ''

    const [activeTab, setActiveTab] = useState<TabKey>(() =>
        initialTab === 'approvals' && isAdmin ? 'approvals' : 'directory'
    )
    const [pendingCount, setPendingCount] = useState(0)
    const [editCount, setEditCount] = useState(0)

    const [employees, setEmployees] = useState<EmployeeRecord[]>([])
    const [departments, setDepartments] = useState<DepartmentItem[]>([])
    const [sections, setSections] = useState<SectionItem[]>([])
    const [designations, setDesignations] = useState<DesignationItem[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [modalMode, setModalMode] = useState<ModalMode>(null)
    const [selected, setSelected] = useState<EmployeeRecord | null>(null)
    const [isLoadingDetails, setIsLoadingDetails] = useState(false)
    const [error, setError] = useState('')
    const [message, setMessage] = useState(routeMessage)
    const [deletingId, setDeletingId] = useState<number | null>(null)

    const handleDeleteEmployee = async (emp: EmployeeRecord) => {
        const { fullName } = getEmployeeDisplay(emp)
        const confirmed = window.confirm(
            `Delete ${fullName}? This will deactivate the employee account.`
        )
        if (!confirmed) return

        setError('')
        setMessage('')
        setDeletingId(emp.id)
        try {
            await softDeleteEmployee(emp.id)
            setEmployees((prev) => prev.filter((item) => item.id !== emp.id))
            setMessage(`${fullName} has been deleted.`)
        } catch (err) {
            setError(getApiError(err, 'Failed to delete employee.'))
        } finally {
            setDeletingId(null)
        }
    }

    const reloadEmployees = async () => {
        try {
            const list = await getEmployees()
            setEmployees(list)
        } catch (err) {
            setError(getApiError(err, 'Failed to load employees.'))
        }
    }

    useEffect(() => {
        let ignore = false

        Promise.all([
            getEmployees(),
            getDepartmentsStructure(),
            isAdmin ? getPendingEmployees().catch(() => []) : Promise.resolve([]),
            getEmployeeUpdateRequests().catch(() => []),
        ])
            .then(([empList, structure, pendingList, editList]) => {
                if (ignore) return
                setEmployees(empList)
                setDepartments(structure.departments ?? [])
                setSections(structure.sections ?? [])
                setDesignations(structure.designations ?? [])
                setEditCount(editList.length)
                if (isAdmin) {
                    setPendingCount(pendingList.length)
                }
            })
            .catch((err) => {
                if (!ignore) setError(getApiError(err, 'Failed to load employees.'))
            })
            .finally(() => {
                if (!ignore) setIsLoading(false)
            })

        return () => {
            ignore = true
        }
    }, [isAdmin])

    const openEmployeeModal = async (emp: EmployeeRecord, mode: 'view' | 'edit') => {
        setError('')
        setSelected(emp)
        setModalMode(mode)
        setIsLoadingDetails(true)
        try {
            const fullDetails = await getEmployeeById(emp.id)
            setSelected(fullDetails)
        } catch (err) {
            setError(getApiError(err, 'Failed to load employee details.'))
        } finally {
            setIsLoadingDetails(false)
        }
    }

    const closeModal = () => {
        setModalMode(null)
        setSelected(null)
    }

    const filteredEmployees = employees.filter((emp) => {
        const q = search.trim().toLowerCase()
        if (!q) return true
        const { code, fullName } = getEmployeeDisplay(emp)
        return (
            fullName.toLowerCase().includes(q) ||
            code.toLowerCase().includes(q) ||
            String(emp.id) === q ||
            getRelationName(emp.department, departments).toLowerCase().includes(q)
        )
    })

    return (
        <div className="w-full p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
                        Employees
                    </h1>
                    <p className="mt-0.5 text-xs text-[#6b7280]">
                        View and update organization employee records
                    </p>
                </div>

                {isHr && (
                    <button
                        type="button"
                        onClick={() => navigate('/employees/create')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(5,140,89,0.4)] hover:bg-[#04784c] cursor-pointer"
                    >
                        <Plus size={14} />
                        Create Employee
                    </button>
                )}

                <Tabs
                    active={activeTab}
                    onChange={setActiveTab}
                    tabs={[
                        { key: 'directory', label: `Employees (${employees.length})` },
                        ...(isAdmin
                            ? [{ key: 'approvals' as const, label: `New Employees (${pendingCount})` }]
                            : []),
                        {
                            key: 'edits',
                            label: `${isAdmin ? 'Edit Requests' : 'My Edits Waiting'} (${editCount})`,
                        },
                    ]}
                />
            </div>

            {activeTab === 'edits' ? (
                <EmployeeEditRequests
                    canReview={isAdmin}
                    onCountChange={setEditCount}
                    onApproved={() => void reloadEmployees()}
                />
            ) : isAdmin && activeTab === 'approvals' ? (
                <EmployeeApprovalPage
                    embedded
                    onCountChange={setPendingCount}
                    onApproved={(msg) => {
                        setMessage(msg)
                        void reloadEmployees()
                    }}
                />
            ) : (
                <>

            {/* Total Employees Card */}
            <div className="mt-6 max-w-xs">
                <div className="flex items-center justify-between rounded-xl border border-[#e5e7eb] bg-white px-5 py-4">
                    <div>
                        <p className="text-xs font-medium text-[#6b7280]">
                            Total Employees
                        </p>
                        <p className="mt-1.5 text-2xl font-bold text-[#111827]">
                            {employees.length}
                        </p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e9f7f0] text-[#058c59]">
                        <Users size={18} />
                    </div>
                </div>
            </div>

            {message && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-[#e9f7f0] px-4 py-2.5 text-xs font-medium text-[#04784c]">
                    {message}
                </div>
            )}

            {error && !modalMode && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-600">
                    {error}
                </div>
            )}

            {/* Employees Table */}
            <div className="mt-5 rounded-xl border border-[#e5e7eb] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f1f5f9] px-5 py-4">
                    <h2 className="text-sm font-bold text-[#111827]">Employee Directory</h2>

                    <div className="flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-[#f8fafc] px-2.5 py-1.5 focus-within:border-[#058c59] focus-within:bg-white">
                        <Search size={14} className="text-[#9ca3af]" />
                        <input
                            type="text"
                            placeholder="Search name, ID, department..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-44 bg-transparent text-xs text-[#111827] placeholder:text-[#9ca3af] outline-none sm:w-56"
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-[#f1f5f9] text-[10px] font-semibold uppercase tracking-wider text-[#9ca3af]">
                                <th className="px-5 py-3">ID</th>
                                <th className="px-4 py-3">Employee</th>
                                <th className="px-4 py-3">Department</th>
                                <th className="px-4 py-3">Designation</th>
                                <th className="px-4 py-3">Assigned Shifts</th>
                                <th className="px-5 py-3 text-right">Actions</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-[#f1f5f9]">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-10 text-center text-xs text-[#6b7280]">
                                        Loading employees...
                                    </td>
                                </tr>
                            ) : filteredEmployees.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-10 text-center text-xs text-[#6b7280]">
                                        No employees found.
                                    </td>
                                </tr>
                            ) : (
                                filteredEmployees.map((emp) => {
                                    const { fullName, initials } = getEmployeeDisplay(emp)
                                    const shifts = emp.assigned_shifts ?? []
                                    return (
                                        <tr key={emp.id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-3.5 text-xs font-semibold text-[#6b7280]">
                                                #{emp.id}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <EmployeeAvatar
                                                        key={emp.profile_image || emp.id}
                                                        src={emp.profile_image}
                                                        name={fullName}
                                                        initials={initials}
                                                    />
                                                    <span className="text-xs font-semibold text-[#111827]">
                                                        {fullName}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-[#374151]">
                                                {getRelationName(emp.department, departments)}
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-[#374151]">
                                                {getRelationName(emp.designation, designations)}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                {shifts.length === 0 ? (
                                                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-[#6b7280]">
                                                        No Shift
                                                    </span>
                                                ) : (
                                                    <span className="rounded-full bg-[#e9f7f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#058c59]">
                                                        {shifts[0].shift_name}
                                                        {shifts.length > 1 ? ` +${shifts.length - 1}` : ''}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-5 py-3.5 text-right">
                                                <div className="inline-flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEmployeeModal(emp, 'view')}
                                                        className="rounded-md border border-[#e5e7eb] bg-white px-2.5 py-1 text-[11px] font-medium text-[#374151] hover:bg-slate-50 cursor-pointer"
                                                    >
                                                        View
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => openEmployeeModal(emp, 'edit')}
                                                        className="rounded-md bg-[#e9f7f0] px-2.5 py-1 text-[11px] font-semibold text-[#058c59] hover:bg-[#d7f0e3] cursor-pointer"
                                                    >
                                                        Edit
                                                    </button>
                                                    {isAdmin && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteEmployee(emp)}
                                                            disabled={deletingId === emp.id}
                                                            className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                                                        >
                                                            {deletingId === emp.id ? 'Deleting...' : 'Delete'}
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

            {/* View / Edit Modal */}
            {modalMode && selected && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#e5e7eb] bg-white shadow-xl"
                    >
                        <div className="flex items-center justify-between border-b border-[#f1f5f9] px-6 py-4">
                            <h2 className="text-base font-bold text-[#111827]">
                                {modalMode === 'view' ? 'Employee Details' : 'Update Employee'}
                            </h2>
                            <button
                                type="button"
                                onClick={closeModal}
                                aria-label="Close"
                                className="rounded-lg p-1 text-[#6b7280] hover:bg-slate-100 cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-6">
                            {isLoadingDetails ? (
                                <p className="text-xs text-[#6b7280]">Loading details...</p>
                            ) : modalMode === 'edit' ? (
                                <EmployeeForm
                                    employee={selected}
                                    departments={departments}
                                    sections={sections}
                                    designations={designations}
                                    onSuccess={async (pendingApproval) => {
                                        await reloadEmployees()
                                        setMessage(
                                            pendingApproval
                                                ? 'Your edit was sent to the Admin for approval. The employee changes after it is approved.'
                                                : 'Employee updated successfully.'
                                        )
                                        closeModal()
                                    }}
                                    onCancel={closeModal}
                                />
                            ) : (() => {
                                const { fullName, initials } = getEmployeeDisplay(selected)
                                const approvalStatus =
                                    selected.employee_approval_status ?? selected.approval_status
                                return (
                                    <div className="space-y-6">
                                        {/* Profile Summary Header */}
                                        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f1f5f9] pb-5">
                                            <div className="flex items-center gap-4">
                                                <EmployeeAvatar
                                                    key={selected.profile_image || selected.id}
                                                    src={selected.profile_image}
                                                    name={fullName}
                                                    initials={initials}
                                                    size="lg"
                                                />
                                                <div>
                                                    <h3 className="text-base font-bold text-[#111827]">
                                                        {fullName}
                                                    </h3>
                                                    <p className="text-xs text-[#6b7280]">
                                                        {selected.employee_code || `#${selected.id}`}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2">
                                                {approvalStatus && (
                                                    <span
                                                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${approvalStatus === 'approved'
                                                                ? 'bg-[#e9f7f0] text-[#058c59]'
                                                                : 'bg-[#fef7e6] text-[#d97706]'
                                                            }`}
                                                    >
                                                        {approvalStatus}
                                                    </span>
                                                )}
                                                {selected.is_active !== undefined && (
                                                    <span
                                                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${selected.is_active
                                                                ? 'bg-[#e9f7f0] text-[#058c59]'
                                                                : 'bg-slate-100 text-[#6b7280]'
                                                            }`}
                                                    >
                                                        {selected.is_active ? 'Active' : 'Inactive'}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            {[
                                                ['Employee Code', selected.employee_code],
                                                ['Full Name', fullName],
                                                ['Email', selected.email],
                                                ['Phone', selected.phone_number],
                                                ['Gender', selected.gender],
                                                ['Date of Birth', selected.date_of_birth],
                                                ['Joining Date', selected.joining_date],
                                                ['Employment Type', selected.employment_type],
                                                ['Department', getRelationName(selected.department, departments)],
                                                ['Section', getRelationName(selected.section, sections)],
                                                ['Designation', getRelationName(selected.designation, designations)],
                                                ['ID Verification', `${selected.id_type ?? '-'} — ${selected.id_verification_number ?? '-'}`],
                                                ['Address', selected.residential_address],
                                                [
                                                    'Created At',
                                                    selected.created_at
                                                        ? new Date(selected.created_at).toLocaleString()
                                                        : '-',
                                                ],
                                            ].map(([label, val]) => (
                                                <div key={label}>
                                                    <p className="text-xs font-medium text-[#6b7280]">{label}</p>
                                                    <p className="mt-1 text-sm font-semibold text-[#111827]">{val || '-'}</p>
                                                </div>
                                            ))}

                                            <div>
                                                <p className="text-xs font-medium text-[#6b7280]">
                                                    ID Verification Document
                                                </p>
                                                {selected.id_verification_file ? (
                                                    <ProtectedFileLink
                                                        url={selected.id_verification_file}
                                                        className="mt-1 inline-block text-sm font-semibold text-[#058c59] underline"
                                                    >
                                                        View Document
                                                    </ProtectedFileLink>
                                                ) : (
                                                    <p className="mt-1 text-sm font-semibold text-[#111827]">-</p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Assigned Shifts (from 9B) */}
                                        <div className="border-t border-[#f1f5f9] pt-5">
                                            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6b7280]">
                                                Assigned Shifts
                                            </h3>
                                            {!selected.assigned_shifts || selected.assigned_shifts.length === 0 ? (
                                                <p className="mt-2 text-xs text-[#6b7280]">
                                                    No active shifts assigned.
                                                </p>
                                            ) : (
                                                <div className="mt-3 space-y-2.5">
                                                    {selected.assigned_shifts.map((shift) => (
                                                        <div
                                                            key={shift.shift_id}
                                                            className="rounded-lg border border-[#e5e7eb] bg-[#f8fafc] p-3.5 text-xs"
                                                        >
                                                            <div className="flex items-center justify-between">
                                                                <span className="font-bold text-[#111827]">
                                                                    {shift.shift_name} ({shift.shift_type})
                                                                </span>
                                                                <span className="rounded-full bg-[#e9f7f0] px-2 py-0.5 text-[10px] font-semibold text-[#058c59]">
                                                                    {shift.start_time} – {shift.end_time}
                                                                </span>
                                                            </div>
                                                            <p className="mt-1 text-[11px] text-[#6b7280]">
                                                                Days: {shift.working_days.join(', ')}
                                                            </p>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )
                            })()}
                        </div>
                    </div>
                </div>
            )}
                </>
            )}
        </div>
    )
}