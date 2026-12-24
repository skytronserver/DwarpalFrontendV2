import { useEffect, useState, type FormEvent } from 'react'
import { Building2, CalendarCheck, Search, Users } from 'lucide-react'
import { getApiError } from '../services/api'
import {
  getDepartmentsStructure,
  type DepartmentItem,
  type DesignationItem,
  type SectionItem,
} from '../services/departmentService'
import { getEmployees, type EmployeeRecord } from '../services/employeeService'
import {
  getShifts,
  submitShiftAssignment,
  submitShiftUpdateRequest,
  type ShiftItem,
} from '../services/shiftService'

type RequestType = 'assign' | 'update'
type AssignMode = 'employees' | 'group' | 'both'

function getEmployeeName(emp: EmployeeRecord): string {
  const full = [
    emp.first_name ?? emp.user?.first_name,
    emp.last_name ?? emp.user?.last_name,
  ]
    .filter(Boolean)
    .join(' ')
  return (
    emp.employee_name ||
    full ||
    emp.full_name ||
    emp.name ||
    `Employee #${emp.id}`
  )
}

function getRelationName(
  value: number | string | { id: number; name: string } | null | undefined,
  fallbackList: { id?: number; name: string }[]
): string {
  if (!value) return '-'
  if (typeof value === 'string') return value
  if (typeof value === 'object') return value.name
  return fallbackList.find((item) => item.id === value)?.name ?? `#${value}`
}

export default function AssignShiftPage() {
  const [shifts, setShifts] = useState<ShiftItem[]>([])
  const [employees, setEmployees] = useState<EmployeeRecord[]>([])
  const [departments, setDepartments] = useState<DepartmentItem[]>([])
  const [sections, setSections] = useState<SectionItem[]>([])
  const [designations, setDesignations] = useState<DesignationItem[]>([])

  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [selectedShiftId, setSelectedShiftId] = useState('')
  const [requestType, setRequestType] = useState<RequestType>('assign')
  const [mode, setMode] = useState<AssignMode>('employees')
  const [reason, setReason] = useState('')

  const [search, setSearch] = useState('')
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<number[]>([])

  const [departmentId, setDepartmentId] = useState('')
  const [sectionId, setSectionId] = useState('')
  const [designationId, setDesignationId] = useState('')

  useEffect(() => {
    let ignore = false

    Promise.all([getShifts(false), getEmployees(), getDepartmentsStructure()])
      .then(([shiftList, empList, structure]) => {
        if (ignore) return
        setShifts(shiftList)
        setEmployees(empList)
        setDepartments(structure.departments ?? [])
        setSections(structure.sections ?? [])
        setDesignations(structure.designations ?? [])
      })
      .catch((err) => {
        if (!ignore) {
          setLoadError(
            getApiError(err, 'Failed to load shifts, employees, or departments.')
          )
        }
      })
      .finally(() => {
        if (!ignore) setIsLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [])

  const showEmployees =
    requestType === 'update' || mode === 'employees' || mode === 'both'
  const showGroup =
    requestType === 'assign' && (mode === 'group' || mode === 'both')

  const filteredSections = sections.filter((sec) => {
    if (!departmentId) return true
    if (sec.department?.id) return String(sec.department.id) === departmentId
    return true
  })

  const filteredEmployees = employees.filter((emp) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    const name = getEmployeeName(emp).toLowerCase()
    const code = (emp.employee_code ?? emp.code ?? '').toLowerCase()
    const dept = getRelationName(emp.department, departments).toLowerCase()
    const desig = getRelationName(emp.designation, designations).toLowerCase()
    return (
      name.includes(q) ||
      code.includes(q) ||
      dept.includes(q) ||
      desig.includes(q) ||
      String(emp.id) === q
    )
  })

  const toggleEmployee = (id: number) => {
    setSelectedEmployeeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const handleDepartmentChange = (nextDeptId: string) => {
    setDepartmentId(nextDeptId)
    if (nextDeptId && sectionId) {
      const stillValid = sections.some(
        (s) =>
          String(s.id) === sectionId &&
          (!s.department?.id || String(s.department.id) === nextDeptId)
      )
      if (!stillValid) setSectionId('')
    }
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubmitError('')
    setSuccessMessage('')

    if (!selectedShiftId) {
      setSubmitError('Please select a shift.')
      return
    }

    if (requestType === 'update') {
      if (selectedEmployeeIds.length === 0) {
        setSubmitError('Select at least one employee to change shift.')
        return
      }
      if (!reason.trim()) {
        setSubmitError('Please enter a reason for the shift change.')
        return
      }

      setIsSubmitting(true)
      try {
        await submitShiftUpdateRequest({
          shift_id: Number(selectedShiftId),
          employee_ids: selectedEmployeeIds,
          reason: reason.trim(),
        })
        const shiftName =
          shifts.find((s) => s.id === Number(selectedShiftId))?.name ??
          `Shift #${selectedShiftId}`
        setSelectedEmployeeIds([])
        setReason('')
        setSuccessMessage(
          `Shift change request to "${shiftName}" submitted for Admin approval.`
        )
      } catch (err) {
        setSubmitError(getApiError(err, 'Failed to submit shift update request.'))
      } finally {
        setIsSubmitting(false)
      }
      return
    }

    const useEmployees = showEmployees ? selectedEmployeeIds : []
    const useDept = showGroup && departmentId ? [Number(departmentId)] : []
    const useSec = showGroup && sectionId ? [Number(sectionId)] : []
    const useDesig = showGroup && designationId ? [Number(designationId)] : []

    const hasGroup = useDept.length > 0 || useSec.length > 0 || useDesig.length > 0

    if (mode === 'employees' && useEmployees.length === 0) {
      setSubmitError('Select at least one employee.')
      return
    }
    if (mode === 'group' && !hasGroup) {
      setSubmitError('Select at least one department, section, or designation.')
      return
    }
    if (mode === 'both' && useEmployees.length === 0 && !hasGroup) {
      setSubmitError('Select at least one employee or a group filter.')
      return
    }

    setIsSubmitting(true)
    try {
      await submitShiftAssignment({
        shift_id: Number(selectedShiftId),
        ...(useEmployees.length > 0 ? { employee_ids: useEmployees } : {}),
        ...(useDept.length > 0 ? { department_ids: useDept } : {}),
        ...(useSec.length > 0 ? { section_ids: useSec } : {}),
        ...(useDesig.length > 0 ? { designation_ids: useDesig } : {}),
      })

      const shiftName =
        shifts.find((s) => s.id === Number(selectedShiftId))?.name ??
        `Shift #${selectedShiftId}`

      setSelectedEmployeeIds([])
      setDepartmentId('')
      setSectionId('')
      setDesignationId('')
      setSuccessMessage(
        `Shift assignment for "${shiftName}" submitted for Admin approval.`
      )
    } catch (err) {
      setSubmitError(getApiError(err, 'Failed to submit shift assignment.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="w-full p-6 space-y-6">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
          Assign Shift
        </h1>
        <p className="mt-1 text-xs text-[#6b7280]">
          Assign an active shift to specific employees or to a department/designation group (submitted for Admin approval)
        </p>
      </div>

      {loadError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {loadError}
        </div>
      )}

      {successMessage && (
        <div className="rounded-lg border border-[#058c59]/25 bg-[#e9f7f0] px-4 py-3 text-xs font-medium text-[#055e3c]">
          {successMessage}
        </div>
      )}

      <div className="rounded-xl border border-[#e5e7eb] bg-white p-6">
        {isLoading ? (
          <p className="py-8 text-center text-xs text-[#6b7280]">
            Loading shifts and employees...
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Request Type Switch */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#111827]">
                Action Type
              </span>
              <div className="inline-flex rounded-lg border border-[#e5e7eb] bg-[#f8fafc] p-1">
                {(
                  [
                    { id: 'assign', label: 'New Shift Assignment' },
                    { id: 'update', label: 'Change Existing Shift' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setRequestType(item.id)
                      setSubmitError('')
                      setSuccessMessage('')
                    }}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      requestType === item.id
                        ? 'bg-[#058c59] text-white shadow-xs'
                        : 'text-[#6b7280] hover:text-[#111827]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 1: Select Shift */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label
                  htmlFor="shift_id"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#111827]"
                >
                  <CalendarCheck size={14} className="text-[#058c59]" />
                  {requestType === 'update' ? 'Select New Shift *' : 'Select Shift *'}
                </label>
                <select
                  id="shift_id"
                  value={selectedShiftId}
                  onChange={(e) => setSelectedShiftId(e.target.value)}
                  className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
                >
                  <option value="">Choose an active shift</option>
                  {shifts.map((shift) => (
                    <option key={shift.id} value={shift.id}>
                      {shift.name} ({shift.start_time} – {shift.end_time})
                    </option>
                  ))}
                </select>
              </div>

              {/* Assignment Mode Switch (only for New Assignment) */}
              {requestType === 'assign' && (
                <div>
                  <span className="mb-1.5 block text-xs font-semibold text-[#111827]">
                    Assign To
                  </span>
                  <div className="inline-flex rounded-lg border border-[#e5e7eb] bg-[#f8fafc] p-1">
                    {(
                      [
                        { id: 'employees', label: 'Select Employees' },
                        { id: 'group', label: 'By Department / Group' },
                        { id: 'both', label: 'Both' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setMode(tab.id)
                          setSubmitError('')
                        }}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          mode === tab.id
                            ? 'bg-[#058c59] text-white shadow-xs'
                            : 'text-[#6b7280] hover:text-[#111827]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Select Specific Employees */}
            {showEmployees && (
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
                    <Users size={14} className="text-[#058c59]" />
                    Employees ({selectedEmployeeIds.length} selected)
                  </label>
                  <div className="relative w-64">
                    <Search
                      size={13}
                      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9ca3af]"
                    />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search name, department..."
                      className="w-full rounded-lg border border-[#e5e7eb] py-1.5 pl-8 pr-2.5 text-xs outline-none focus:border-[#058c59]"
                    />
                  </div>
                </div>

                <div className="max-h-60 overflow-y-auto rounded-xl border border-[#e5e7eb] divide-y divide-[#f1f5f9]">
                  {filteredEmployees.length === 0 ? (
                    <p className="px-3 py-4 text-center text-xs text-[#6b7280]">
                      No employees found.
                    </p>
                  ) : (
                    filteredEmployees.map((emp) => {
                      const checked = selectedEmployeeIds.includes(emp.id)
                      const deptName = getRelationName(emp.department, departments)
                      const desigName = getRelationName(emp.designation, designations)
                      const currentShifts = emp.assigned_shifts ?? []

                      return (
                        <label
                          key={emp.id}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-slate-50 cursor-pointer"
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleEmployee(emp.id)}
                              className="h-4 w-4 rounded accent-[#058c59]"
                            />
                            <div>
                              <p className="font-semibold text-[#111827]">
                                {getEmployeeName(emp)}{' '}
                                <span className="font-normal text-[#6b7280]">
                                  #{emp.id}
                                </span>
                              </p>
                              <p className="text-[11px] text-[#6b7280]">
                                {deptName} · {desigName}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0">
                            {currentShifts.length > 0 ? (
                              <span className="rounded-full bg-[#e9f7f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#058c59]">
                                {currentShifts[0].shift_name}
                                {currentShifts.length > 1
                                  ? ` +${currentShifts.length - 1}`
                                  : ''}
                              </span>
                            ) : (
                              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-[#6b7280]">
                                No Shift
                              </span>
                            )}
                          </div>
                        </label>
                      )
                    })
                  )}
                </div>
              </div>
            )}

            {/* Assign by Department / Section / Designation */}
            {showGroup && (
              <div className="space-y-4 rounded-xl border border-[#e5e7eb] bg-[#f9fafb] p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
                  <Building2 size={14} className="text-[#058c59]" />
                  Assign by Department, Section & Designation
                </div>
                <p className="text-[11px] text-[#6b7280]">
                  Only active, approved employees matching all selected dropdowns will be assigned.
                </p>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <label
                      htmlFor="group_department"
                      className="mb-1 block text-xs font-medium text-[#374151]"
                    >
                      Department
                    </label>
                    <select
                      id="group_department"
                      value={departmentId}
                      onChange={(e) => handleDepartmentChange(e.target.value)}
                      className="w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-xs text-[#111827] outline-none focus:border-[#058c59]"
                    >
                      <option value="">All Departments</option>
                      {departments.map((d) =>
                        d.id ? (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ) : null
                      )}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="group_section"
                      className="mb-1 block text-xs font-medium text-[#374151]"
                    >
                      Section
                    </label>
                    <select
                      id="group_section"
                      value={sectionId}
                      onChange={(e) => setSectionId(e.target.value)}
                      className="w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-xs text-[#111827] outline-none focus:border-[#058c59]"
                    >
                      <option value="">All Sections</option>
                      {filteredSections.map((s) =>
                        s.id ? (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ) : null
                      )}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="group_designation"
                      className="mb-1 block text-xs font-medium text-[#374151]"
                    >
                      Designation
                    </label>
                    <select
                      id="group_designation"
                      value={designationId}
                      onChange={(e) => setDesignationId(e.target.value)}
                      className="w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-xs text-[#111827] outline-none focus:border-[#058c59]"
                    >
                      <option value="">All Designations</option>
                      {designations.map((g) =>
                        g.id ? (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ) : null
                      )}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {requestType === 'update' && (
              <div>
                <label
                  htmlFor="shift_change_reason"
                  className="mb-1.5 block text-xs font-semibold text-[#111827]"
                >
                  Reason for Shift Change *
                </label>
                <textarea
                  id="shift_change_reason"
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Shift changed due to operational requirements."
                  className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-xs text-[#111827] outline-none focus:border-[#058c59]"
                />
              </div>
            )}

            {submitError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {submitError}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-lg bg-[#058c59] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(5,140,89,0.4)] hover:bg-[#04784c] disabled:opacity-70 cursor-pointer"
              >
                {isSubmitting
                  ? 'Submitting...'
                  : requestType === 'update'
                    ? 'Submit Shift Change'
                    : 'Submit Assignment'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
