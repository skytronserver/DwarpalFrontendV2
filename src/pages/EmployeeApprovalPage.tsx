import { useEffect, useState } from 'react'
import { CheckCircle2, RefreshCw, UserCheck, X, XCircle } from 'lucide-react'
import { EmployeeAvatar } from '../components/EmployeeAvatar'
import { getApiError } from '../services/api'
import {
    getDepartmentsStructure,
    type DepartmentItem,
    type DesignationItem,
    type SectionItem,
} from '../services/departmentService'
import {
    getEmployeeById,
    getPendingEmployees,
    reviewEmployee,
    type EmployeeRecord,
} from '../services/employeeService'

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

interface EmployeeApprovalPageProps {
    embedded?: boolean
    onApproved?: (message: string) => void
    onCountChange?: (count: number) => void
}

export default function EmployeeApprovalPage({
    embedded = false,
    onApproved,
    onCountChange,
}: EmployeeApprovalPageProps) {
    const [pendingEmployees, setPendingEmployees] = useState<EmployeeRecord[]>([])
    const [departments, setDepartments] = useState<DepartmentItem[]>([])
    const [sections, setSections] = useState<SectionItem[]>([])
    const [designations, setDesignations] = useState<DesignationItem[]>([])

    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')

    const [rejectingId, setRejectingId] = useState<number | null>(null)
    const [rejectionReasons, setRejectionReasons] = useState<Record<number, string>>({})
    const [submittingId, setSubmittingId] = useState<number | null>(null)

    const [selectedEmployee, setSelectedEmployee] = useState<EmployeeRecord | null>(null)
    const [isDetailLoading, setIsDetailLoading] = useState(false)

    const loadPending = async () => {
        setIsLoading(true)
        setError('')
        try {
            const [pendingList, structure] = await Promise.all([
                getPendingEmployees(),
                getDepartmentsStructure().catch(() => null),
            ])
            setPendingEmployees(pendingList)
            onCountChange?.(pendingList.length)
            if (structure) {
                setDepartments(structure.departments ?? [])
                setSections(structure.sections ?? [])
                setDesignations(structure.designations ?? [])
            }
        } catch (err) {
            setError(getApiError(err, 'Failed to load pending employees.'))
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        let ignore = false

        Promise.all([
            getPendingEmployees(),
            getDepartmentsStructure().catch(() => null),
        ])
            .then(([pendingList, structure]) => {
                if (ignore) return
                setPendingEmployees(pendingList)
                onCountChange?.(pendingList.length)
                if (structure) {
                    setDepartments(structure.departments ?? [])
                    setSections(structure.sections ?? [])
                    setDesignations(structure.designations ?? [])
                }
            })
            .catch((err) => {
                if (!ignore) {
                    setError(getApiError(err, 'Failed to load pending employees.'))
                }
            })
            .finally(() => {
                if (!ignore) setIsLoading(false)
            })

        return () => {
            ignore = true
        }
    }, [onCountChange])

    const openDetails = async (emp: EmployeeRecord) => {
        setSelectedEmployee(emp)
        setIsDetailLoading(true)
        try {
            const details = await getEmployeeById(emp.id)
            setSelectedEmployee(details)
        } catch (err) {
            setError(getApiError(err, 'Failed to load full employee details.'))
        } finally {
            setIsDetailLoading(false)
        }
    }

    const handleDecision = async (
        employeeId: number,
        action: 'approve' | 'reject'
    ) => {
        setError('')
        setSuccessMessage('')

        const reason = (rejectionReasons[employeeId] ?? '').trim()
        if (action === 'reject' && !reason) {
            setError('Please enter a rejection reason before rejecting.')
            return
        }

        setSubmittingId(employeeId)
        try {
            await reviewEmployee(
                employeeId,
                action === 'approve'
                    ? { action: 'approve' }
                    : { action: 'reject', rejection_reason: reason }
            )
            setPendingEmployees((prev) => {
                const next = prev.filter((item) => item.id !== employeeId)
                onCountChange?.(next.length)
                return next
            })
            setRejectingId(null)
            if (selectedEmployee?.id === employeeId) {
                setSelectedEmployee(null)
            }
            const msg =
                action === 'approve'
                    ? 'Employee approved and activated.'
                    : 'Employee rejected.'
            setSuccessMessage(msg)
            if (action === 'approve') {
                onApproved?.(msg)
            }
        } catch (err) {
            setError(getApiError(err, `Failed to ${action} employee.`))
        } finally {
            setSubmittingId(null)
        }
    }

    return (
        <div className={embedded ? 'mt-5 space-y-5' : 'w-full p-6 space-y-6'}>
            {embedded ? (
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={loadPending}
                        disabled={isLoading}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#e5e7eb] bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-[#f3f5f8] disabled:opacity-60 cursor-pointer"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                        Refresh
                    </button>
                </div>
            ) : (
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-[22px] font-bold tracking-[-0.4px] text-[#111827]">
                            Employee Approval
                        </h1>
                        <p className="mt-1 text-[13px] text-[#6b7280]">
                            Review newly created employees and approve or reject their onboarding
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={loadPending}
                        disabled={isLoading}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#e5e7eb] bg-white px-4 py-2 text-[13px] font-semibold text-[#111827] hover:bg-[#f3f5f8] disabled:opacity-60 cursor-pointer"
                    >
                        <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                        Refresh
                    </button>
                </div>
            )}

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
                    {error}
                </div>
            )}

            {successMessage && (
                <div className="rounded-lg border border-[#058c59]/25 bg-[#e9f7f0] px-4 py-3 text-[13px] font-medium text-[#055e3c]">
                    {successMessage}
                </div>
            )}

            <div className="rounded-xl border border-[#e5e7eb] bg-white p-5">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-[12px] font-medium text-[#6b7280]">
                            Pending Employee Approvals
                        </p>
                        <p className="mt-1 text-[24px] font-bold text-[#111827]">
                            {isLoading ? '...' : pendingEmployees.length}
                        </p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e9f7f0] text-[#058c59]">
                        <UserCheck className="h-5 w-5" />
                    </div>
                </div>
            </div>

            {isLoading ? (
                <div className="rounded-xl border border-[#e5e7eb] bg-white px-6 py-10 text-center text-[13px] text-[#6b7280]">
                    Loading pending employees...
                </div>
            ) : pendingEmployees.length === 0 ? (
                <div className="rounded-xl border border-[#e5e7eb] bg-white px-6 py-10 text-center text-[13px] text-[#6b7280]">
                    No pending employee approvals right now.
                </div>
            ) : (
                <div className="space-y-4">
                    {pendingEmployees.map((emp) => {
                        const { code, fullName, initials } = getEmployeeDisplay(emp)
                        const email = emp.email ?? emp.user?.email ?? '-'
                        const phone = emp.phone_number ?? emp.user?.phone_number ?? '-'
                        const deptName = getRelationName(emp.department, departments)
                        const sectionName = getRelationName(emp.section, sections)
                        const designationName = getRelationName(emp.designation, designations)
                        const isBusy = submittingId === emp.id
                        const isRejectOpen = rejectingId === emp.id

                        return (
                            <div
                                key={emp.id}
                                className="rounded-xl border border-[#e5e7eb] bg-white p-5 shadow-xs"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-4">
                                    <div className="flex items-center gap-3.5">
                                        <EmployeeAvatar
                                            src={emp.profile_image}
                                            name={fullName}
                                            initials={initials}
                                        />
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h2 className="text-[15px] font-bold text-[#111827]">
                                                    {fullName}
                                                </h2>
                                                {code && (
                                                    <span className="rounded bg-[#f3f5f8] px-2 py-0.5 text-[11px] font-semibold text-[#6b7280]">
                                                        {code}
                                                    </span>
                                                )}
                                                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                                                    Pending
                                                </span>
                                            </div>
                                            <p className="mt-0.5 text-[12px] text-[#6b7280]">
                                                {email} · {phone}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => openDetails(emp)}
                                            className="rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-2 text-[12px] font-semibold text-[#111827] hover:bg-[#f3f5f8]"
                                        >
                                            View Details
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setRejectingId(isRejectOpen ? null : emp.id)
                                            }
                                            disabled={isBusy}
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-[12px] font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
                                        >
                                            <XCircle className="h-4 w-4" />
                                            Reject
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDecision(emp.id, 'approve')}
                                            disabled={isBusy}
                                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#058c59] px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-[#055e3c] disabled:opacity-60"
                                        >
                                            <CheckCircle2 className="h-4 w-4" />
                                            {isBusy ? 'Processing...' : 'Approve'}
                                        </button>
                                    </div>
                                </div>

                                <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg bg-[#f9fafb] p-3.5 text-[12px] sm:grid-cols-3">
                                    <div>
                                        <span className="font-semibold text-[#6b7280]">Department: </span>
                                        <span className="text-[#111827]">{deptName}</span>
                                    </div>
                                    <div>
                                        <span className="font-semibold text-[#6b7280]">Section: </span>
                                        <span className="text-[#111827]">{sectionName}</span>
                                    </div>
                                    <div>
                                        <span className="font-semibold text-[#6b7280]">Designation: </span>
                                        <span className="text-[#111827]">{designationName}</span>
                                    </div>
                                </div>

                                {isRejectOpen && (
                                    <div className="mt-4 rounded-lg border border-red-200 bg-red-50/50 p-4">
                                        <label className="block text-[12px] font-semibold text-[#111827]">
                                            Rejection Reason *
                                        </label>
                                        <textarea
                                            rows={2}
                                            value={rejectionReasons[emp.id] ?? ''}
                                            onChange={(e) =>
                                                setRejectionReasons((prev) => ({
                                                    ...prev,
                                                    [emp.id]: e.target.value,
                                                }))
                                            }
                                            placeholder="Please provide valid identity verification documents."
                                            className="mt-1.5 w-full rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-[13px] text-[#111827] outline-none focus:border-[#058c59]"
                                        />
                                        <div className="mt-3 flex justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setRejectingId(null)}
                                                className="rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#6b7280] hover:bg-[#f3f5f8]"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDecision(emp.id, 'reject')}
                                                disabled={isBusy}
                                                className="rounded-lg bg-red-600 px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-red-700 disabled:opacity-60"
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

            {selectedEmployee && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#e5e7eb] bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between border-b border-[#e5e7eb] pb-3">
                            <h2 className="text-[16px] font-bold text-[#111827]">
                                Pending Employee Details
                            </h2>
                            <button
                                type="button"
                                onClick={() => setSelectedEmployee(null)}
                                className="rounded-lg p-1 text-[#6b7280] hover:bg-[#f3f5f8]"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {isDetailLoading ? (
                            <div className="py-10 text-center text-[13px] text-[#6b7280]">
                                Loading details...
                            </div>
                        ) : (
                            <div className="mt-4 space-y-5">
                                {(() => {
                                    const { code, fullName, initials } =
                                        getEmployeeDisplay(selectedEmployee)
                                    return (
                                        <div className="flex items-center gap-4 border-b border-[#f3f5f8] pb-4">
                                            <EmployeeAvatar
                                                src={selectedEmployee.profile_image}
                                                name={fullName}
                                                initials={initials}
                                                size="lg"
                                            />
                                            <div>
                                                <h3 className="text-[16px] font-bold text-[#111827]">
                                                    {fullName}
                                                </h3>
                                                <p className="text-[12px] text-[#6b7280]">
                                                    {code || `ID #${selectedEmployee.id}`}
                                                </p>
                                            </div>
                                        </div>
                                    )
                                })()}

                                <div className="grid grid-cols-1 gap-4 text-[13px] sm:grid-cols-2">
                                    <div>
                                        <p className="text-[11px] font-semibold text-[#6b7280]">Email</p>
                                        <p className="mt-0.5 font-medium text-[#111827]">
                                            {selectedEmployee.email ?? selectedEmployee.user?.email ?? '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-semibold text-[#6b7280]">Phone</p>
                                        <p className="mt-0.5 font-medium text-[#111827]">
                                            {selectedEmployee.phone_number ??
                                                selectedEmployee.user?.phone_number ??
                                                '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-semibold text-[#6b7280]">Gender</p>
                                        <p className="mt-0.5 font-medium text-[#111827]">
                                            {selectedEmployee.gender || '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-semibold text-[#6b7280]">
                                            Date of Birth
                                        </p>
                                        <p className="mt-0.5 font-medium text-[#111827]">
                                            {selectedEmployee.date_of_birth || '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-semibold text-[#6b7280]">
                                            Joining Date
                                        </p>
                                        <p className="mt-0.5 font-medium text-[#111827]">
                                            {selectedEmployee.joining_date || '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-semibold text-[#6b7280]">
                                            Employment Type
                                        </p>
                                        <p className="mt-0.5 font-medium text-[#111827]">
                                            {selectedEmployee.employment_type || '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-semibold text-[#6b7280]">
                                            Department
                                        </p>
                                        <p className="mt-0.5 font-medium text-[#111827]">
                                            {getRelationName(selectedEmployee.department, departments)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-semibold text-[#6b7280]">Section</p>
                                        <p className="mt-0.5 font-medium text-[#111827]">
                                            {getRelationName(selectedEmployee.section, sections)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-semibold text-[#6b7280]">
                                            Designation
                                        </p>
                                        <p className="mt-0.5 font-medium text-[#111827]">
                                            {getRelationName(selectedEmployee.designation, designations)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-semibold text-[#6b7280]">
                                            ID Verification
                                        </p>
                                        <p className="mt-0.5 font-medium text-[#111827]">
                                            {selectedEmployee.id_type || '-'} —{' '}
                                            {selectedEmployee.id_verification_number || '-'}
                                        </p>
                                    </div>
                                    <div className="sm:col-span-2">
                                        <p className="text-[11px] font-semibold text-[#6b7280]">Address</p>
                                        <p className="mt-0.5 font-medium text-[#111827]">
                                            {selectedEmployee.residential_address || '-'}
                                        </p>
                                    </div>
                                    {selectedEmployee.id_verification_file && (
                                        <div className="sm:col-span-2">
                                            <p className="text-[11px] font-semibold text-[#6b7280]">
                                                ID Verification Document
                                            </p>
                                            <a
                                                href={selectedEmployee.id_verification_file}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="mt-0.5 inline-block text-[13px] font-semibold text-[#058c59] underline"
                                            >
                                                View Document
                                            </a>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}