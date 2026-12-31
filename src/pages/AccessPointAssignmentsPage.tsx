import { useEffect, useState, type FormEvent } from 'react'
import { CheckCircle2, RefreshCw, ShieldCheck, UserPlus, XCircle } from 'lucide-react'
import { getApiError } from '../services/api'
import { getEmployees } from '../services/employeeService'
import {
  assignAccessPointToEmployee,
  getAccessPointsDropdown,
  getAccessRoutesOverview,
  getPersonAccessRouteDetails,
  unassignAccessPointFromEmployee,
  type AccessPointDropdownItem,
  type AccessPointItem,
} from '../services/techAdminService'

interface EmployeeOption {
  id: number
  label: string
}

export default function AccessPointAssignmentsPage() {
  const [employees, setEmployees] = useState<EmployeeOption[]>([])
  const [accessPoints, setAccessPoints] = useState<AccessPointDropdownItem[]>([])
  const [isLoadingData, setIsLoadingData] = useState(true)

  const [selectedEmployeeId, setSelectedEmployeeId] = useState('')
  const [selectedAccessPointId, setSelectedAccessPointId] = useState('')
  const [remarks, setRemarks] = useState('')
  const [actionMode, setActionMode] = useState<'assign' | 'unassign'>('assign')

  const [currentPoints, setCurrentPoints] = useState<AccessPointItem[]>([])
  const [isLoadingCurrent, setIsLoadingCurrent] = useState(false)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const loadInitialOptions = async () => {
    setIsLoadingData(true)
    setError('')
    try {
      const [apList, overviewRes, employeeRes] = await Promise.allSettled([
        getAccessPointsDropdown(),
        getAccessRoutesOverview(),
        getEmployees(),
      ])

      if (apList.status === 'fulfilled') {
        setAccessPoints(apList.value)
      }

      const optionMap = new Map<number, string>()

      if (employeeRes.status === 'fulfilled') {
        for (const emp of employeeRes.value) {
          const fullName =
            emp.employee_name ||
            emp.full_name ||
            emp.name ||
            `${emp.first_name ?? emp.user?.first_name ?? ''} ${emp.last_name ?? emp.user?.last_name ?? ''}`.trim()
          optionMap.set(emp.id, fullName || `Employee #${emp.id}`)
        }
      }

      if (overviewRes.status === 'fulfilled') {
        for (const u of overviewRes.value.users_with_routes ?? []) {
          if (!optionMap.has(u.user_id)) {
            optionMap.set(u.user_id, u.name || `User #${u.user_id}`)
          }
        }
        for (const u of overviewRes.value.users_without_routes ?? []) {
          if (!optionMap.has(u.user_id)) {
            optionMap.set(u.user_id, u.name || `User #${u.user_id}`)
          }
        }
      }

      const merged = Array.from(optionMap.entries())
        .map(([id, label]) => ({ id, label: `${label} (#${id})` }))
        .sort((a, b) => a.label.localeCompare(b.label))

      setEmployees(merged)
    } catch (err) {
      setError(getApiError(err, 'Failed to load employees or access points.'))
    } finally {
      setIsLoadingData(false)
    }
  }

  useEffect(() => {
    let ignore = false

    Promise.allSettled([
      getAccessPointsDropdown(),
      getAccessRoutesOverview(),
      getEmployees(),
    ])
      .then(([apList, overviewRes, employeeRes]) => {
        if (ignore) return

        if (apList.status === 'fulfilled') {
          setAccessPoints(apList.value)
        }

        const optionMap = new Map<number, string>()

        if (employeeRes.status === 'fulfilled') {
          for (const emp of employeeRes.value) {
            const fullName =
              emp.employee_name ||
              emp.full_name ||
              emp.name ||
              `${emp.first_name ?? emp.user?.first_name ?? ''} ${emp.last_name ?? emp.user?.last_name ?? ''}`.trim()
            optionMap.set(emp.id, fullName || `Employee #${emp.id}`)
          }
        }

        if (overviewRes.status === 'fulfilled') {
          for (const u of overviewRes.value.users_with_routes ?? []) {
            if (!optionMap.has(u.user_id)) {
              optionMap.set(u.user_id, u.name || `User #${u.user_id}`)
            }
          }
          for (const u of overviewRes.value.users_without_routes ?? []) {
            if (!optionMap.has(u.user_id)) {
              optionMap.set(u.user_id, u.name || `User #${u.user_id}`)
            }
          }
        }

        const merged = Array.from(optionMap.entries())
          .map(([id, label]) => ({ id, label: `${label} (#${id})` }))
          .sort((a, b) => a.label.localeCompare(b.label))

        setEmployees(merged)
      })
      .finally(() => {
        if (!ignore) setIsLoadingData(false)
      })

    return () => {
      ignore = true
    }
  }, [])

  const fetchEmployeePoints = async (employeeId: string) => {
    if (!employeeId) {
      setCurrentPoints([])
      return
    }

    setIsLoadingCurrent(true)
    try {
      const details = await getPersonAccessRouteDetails(Number(employeeId))
      const points = new Map<number, AccessPointItem>()
      const routes = [
        details.primary_department_route,
        ...details.additional_department_routes.map((item) => item.route),
        ...details.individual_routes,
      ]
      for (const route of routes) {
        for (const step of route?.points ?? []) {
          points.set(step.access_point_id, {
            id: step.access_point_id,
            name: step.access_point_name,
            point_type: '',
          })
        }
      }
      for (const point of details.direct_access_points) points.set(point.id, point)
      setCurrentPoints([...points.values()])
    } catch {
      setCurrentPoints([])
    } finally {
      setIsLoadingCurrent(false)
    }
  }

  const handleEmployeeChange = (value: string) => {
    setSelectedEmployeeId(value)
    setError('')
    setSuccessMessage('')
    void fetchEmployeePoints(value)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccessMessage('')

    const empId = Number(selectedEmployeeId)
    const apId = Number(selectedAccessPointId)

    if (!empId) {
      setError('Please select an employee.')
      return
    }
    if (!apId) {
      setError('Please select an access point.')
      return
    }

    setIsSubmitting(true)
    try {
      const payload = {
        employee_id: empId,
        access_point_id: apId,
        remarks: remarks.trim() || undefined,
      }

      if (actionMode === 'assign') {
        await assignAccessPointToEmployee(payload)
        setSuccessMessage('Access point assigned to employee successfully.')
      } else {
        await unassignAccessPointFromEmployee(payload)
        setSuccessMessage('Access point unassigned from employee successfully.')
      }

      setRemarks('')
      await fetchEmployeePoints(selectedEmployeeId)
    } catch (err) {
      setError(
        getApiError(
          err,
          `Failed to ${actionMode} access point for this employee.`
        )
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleQuickUnassign = async (apId: number) => {
    if (!selectedEmployeeId) return
    setError('')
    setSuccessMessage('')
    setIsSubmitting(true)

    try {
      await unassignAccessPointFromEmployee({
        employee_id: Number(selectedEmployeeId),
        access_point_id: apId,
        remarks: remarks.trim() || undefined,
      })
      setSuccessMessage('Access point unassigned successfully.')
      await fetchEmployeePoints(selectedEmployeeId)
    } catch (err) {
      setError(getApiError(err, 'Failed to unassign access point.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="w-full p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
            Employee Access Point Assignments
          </h1>
          <p className="mt-1 text-xs text-[#6b7280]">
            Manually assign or unassign individual gates and doors for an employee
          </p>
        </div>

        <button
          type="button"
          onClick={loadInitialOptions}
          disabled={isLoadingData}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {successMessage && (
        <div className="flex items-center gap-2 rounded-lg border border-[#cdebd9] bg-[#e9f7f0] px-4 py-3 text-xs font-medium text-[#055e3c]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Assign / Unassign Form Card */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[#e5e7eb] bg-white p-5 space-y-5"
      >
        {/* Mode Switch */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActionMode('assign')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold border cursor-pointer transition-colors ${
              actionMode === 'assign'
                ? 'bg-[#058c59] text-white border-[#058c59]'
                : 'bg-white text-[#111827] border-[#e5e7eb] hover:bg-slate-50'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Assign Access Point
          </button>

          <button
            type="button"
            onClick={() => setActionMode('unassign')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold border cursor-pointer transition-colors ${
              actionMode === 'unassign'
                ? 'bg-red-600 text-white border-red-600'
                : 'bg-white text-[#111827] border-[#e5e7eb] hover:bg-slate-50'
            }`}
          >
            <XCircle className="h-3.5 w-3.5" />
            Unassign Access Point
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Employee Dropdown */}
          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1.5">
              Employee *
            </label>
            <select
              value={selectedEmployeeId}
              onChange={(e) => handleEmployeeChange(e.target.value)}
              disabled={isLoadingData}
              className="w-full rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs text-[#111827] focus:border-[#058c59] focus:outline-none"
            >
              <option value="">
                {isLoadingData ? 'Loading employees...' : 'Select an employee'}
              </option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.label}
                </option>
              ))}
            </select>
          </div>

          {/* Access Point Dropdown */}
          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1.5">
              Access Point *
            </label>
            <select
              value={selectedAccessPointId}
              onChange={(e) => setSelectedAccessPointId(e.target.value)}
              disabled={isLoadingData}
              className="w-full rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs text-[#111827] focus:border-[#058c59] focus:outline-none"
            >
              <option value="">
                {isLoadingData ? 'Loading access points...' : 'Select an access point'}
              </option>
              {accessPoints.map((ap) => (
                <option key={ap.id} value={ap.id}>
                  {ap.name} (#{ap.id})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Remarks */}
        <div>
          <label className="block text-xs font-semibold text-[#111827] mb-1.5">
            Remarks (Optional)
          </label>
          <textarea
            rows={2}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder={
              actionMode === 'assign'
                ? 'e.g. Additional access required for operational duties.'
                : 'e.g. Employee no longer requires this additional access.'
            }
            className="w-full rounded-lg border border-[#e5e7eb] px-3 py-2 text-xs text-[#111827] focus:border-[#058c59] focus:outline-none"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting || isLoadingData}
            className={`rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer ${
              actionMode === 'assign'
                ? 'bg-[#058c59] hover:bg-[#055e3c]'
                : 'bg-red-600 hover:bg-red-700'
            }`}
          >
            {isSubmitting
              ? 'Processing...'
              : actionMode === 'assign'
                ? 'Assign Access Point'
                : 'Unassign Access Point'}
          </button>
        </div>
      </form>

      {/* Current Assigned Access Points for Selected Employee */}
      {selectedEmployeeId && (
        <div className="rounded-xl border border-[#e5e7eb] bg-white p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#111827]">
            Current Assigned Access Points
          </h2>

          {isLoadingCurrent ? (
            <p className="text-xs text-[#6b7280]">Loading current access points...</p>
          ) : currentPoints.length === 0 ? (
            <p className="text-xs text-[#6b7280]">
              No active access points found for this employee.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {currentPoints.map((ap, idx) => (
                <div
                  key={`${ap.id}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#e5e7eb] bg-slate-50 px-3 py-2.5"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#058c59]" />
                    <span className="truncate text-xs font-medium text-[#111827]">
                      {ap.name} (#{ap.id})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleQuickUnassign(ap.id)}
                    disabled={isSubmitting}
                    className="shrink-0 rounded border border-red-200 bg-white px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                  >
                    Unassign
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
