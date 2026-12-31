import { useEffect, useState } from 'react'
import { CheckCircle2, RefreshCw, Users, XCircle } from 'lucide-react'
import { getApiError } from '../services/api'
import {
  getPendingShiftAssignmentSubmissions,
  getPendingShiftUpdateRequests,
  reviewShiftAssignmentSubmission,
  reviewShiftUpdateRequest,
  type PendingShiftAssignmentSubmission,
  type PendingShiftUpdateRequest,
  type ShiftAssignedEmployee,
} from '../services/shiftService'

function getSubmissionId(item: PendingShiftAssignmentSubmission): string {
  const raw = item.submission_id ?? item.id
  return raw !== undefined && raw !== null ? String(raw) : ''
}

function getUpdateId(item: PendingShiftUpdateRequest): string {
  const raw = item.update_id ?? item.id
  return raw !== undefined && raw !== null ? String(raw) : ''
}

function getSubmitterLabel(
  submittedBy: PendingShiftAssignmentSubmission['submitted_by']
): string {
  if (!submittedBy) return ''
  if (typeof submittedBy === 'string') return submittedBy
  const fullName = [submittedBy.first_name, submittedBy.last_name]
    .filter(Boolean)
    .join(' ')
  return submittedBy.name || fullName || submittedBy.phone_number || ''
}

type EmployeeWithShifts = ShiftAssignedEmployee & {
  assigned_shifts?: { shift_id: number; shift_name: string }[]
}

function ApprovalEmployeeCards({
  employeesList,
  empIds,
}: {
  employeesList: EmployeeWithShifts[]
  empIds: number[]
}) {
  if (employeesList.length === 0) {
    return (
      <div>
        <span className="font-semibold text-[#6b7280]">Employee IDs: </span>
        <span className="text-[#111827]">
          {empIds.length > 0 ? empIds.join(', ') : 'None'}
        </span>
      </div>
    )
  }

  return (
    <div>
      <p className="mb-2 font-semibold text-[#6b7280]">
        Employees ({employeesList.length})
      </p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {employeesList.map((emp) => {
          const fullName =
            emp.employee_name ||
            [emp.first_name, emp.last_name].filter(Boolean).join(' ') ||
            `Employee #${emp.id}`
          const deptLabel =
            typeof emp.department === 'object' && emp.department
              ? emp.department.name
              : emp.department
          const desigLabel =
            typeof emp.designation === 'object' && emp.designation
              ? emp.designation.name
              : emp.designation
          const currentShift = emp.assigned_shifts?.[0]?.shift_name

          return (
            <div
              key={emp.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-[#e5e7eb] bg-white px-3 py-2"
            >
              <div>
                <p className="font-semibold text-[#111827]">{fullName}</p>
                <p className="text-[11px] text-[#6b7280]">
                  {[deptLabel, desigLabel].filter(Boolean).join(' · ') ||
                    emp.email ||
                    emp.phone_number}
                </p>
                {currentShift && (
                  <p className="mt-0.5 text-[11px] text-[#6b7280]">
                    Current shift: <span className="font-medium text-[#111827]">{currentShift}</span>
                  </p>
                )}
              </div>
              {emp.employee_code && (
                <span className="rounded bg-[#f3f5f8] px-2 py-0.5 text-[11px] font-semibold text-[#374151]">
                  {emp.employee_code}
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

interface ShiftAssignmentApprovalPageProps {
  embedded?: boolean
  onApproved?: (message: string) => void
  onCountChange?: (count: number) => void
}

export default function ShiftAssignmentApprovalPage({
  embedded = false,
  onApproved,
  onCountChange,
}: ShiftAssignmentApprovalPageProps) {
  const [submissions, setSubmissions] = useState<PendingShiftAssignmentSubmission[]>([])
  const [updateRequests, setUpdateRequests] = useState<PendingShiftUpdateRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const [rejectingKey, setRejectingKey] = useState<string | null>(null)
  const [rejectionReasons, setRejectionReasons] = useState<Record<string, string>>({})
  const [submittingKey, setSubmittingKey] = useState<string | null>(null)

  const loadAll = async () => {
    setIsLoading(true)
    setError('')
    try {
      const [assignList, updateList] = await Promise.all([
        getPendingShiftAssignmentSubmissions(),
        getPendingShiftUpdateRequests(),
      ])
      setSubmissions(assignList)
      setUpdateRequests(updateList)
      onCountChange?.(assignList.length + updateList.length)
    } catch (err) {
      setError(getApiError(err, 'Failed to load pending shift assignments.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let ignore = false

    Promise.all([
      getPendingShiftAssignmentSubmissions(),
      getPendingShiftUpdateRequests(),
    ])
      .then(([assignList, updateList]) => {
        if (ignore) return
        setSubmissions(assignList)
        setUpdateRequests(updateList)
        onCountChange?.(assignList.length + updateList.length)
      })
      .catch((err) => {
        if (!ignore) {
          setError(getApiError(err, 'Failed to load pending shift assignments.'))
        }
      })
      .finally(() => {
        if (!ignore) setIsLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [onCountChange])

  const submitDecision = async (
    kind: 'assign' | 'update',
    id: string,
    action: 'approve' | 'reject',
    reason: string
  ) => {
    setError('')
    setSuccessMessage('')

    if (!id.trim()) {
      setError('Request ID is required.')
      return
    }
    if (action === 'reject' && !reason.trim()) {
      setError('Rejection reason is required when rejecting.')
      return
    }

    const key = `${kind}-${id}`
    setSubmittingKey(key)

    const payload =
      action === 'approve'
        ? ({ action: 'approve' } as const)
        : ({ action: 'reject', rejection_reason: reason.trim() } as const)

    try {
      if (kind === 'update') {
        await reviewShiftUpdateRequest(id.trim(), payload)
        setUpdateRequests((prev) => {
          const next = prev.filter((item) => getUpdateId(item) !== id.trim())
          onCountChange?.(submissions.length + next.length)
          return next
        })
        const msg =
          action === 'approve'
            ? `Shift change request #${id} approved.`
            : `Shift change request #${id} rejected.`
        setSuccessMessage(msg)
        if (action === 'approve') {
          onApproved?.(msg)
        }
      } else {
        await reviewShiftAssignmentSubmission(id.trim(), payload)
        setSubmissions((prev) => {
          const next = prev.filter((item) => getSubmissionId(item) !== id.trim())
          onCountChange?.(next.length + updateRequests.length)
          return next
        })
        const msg =
          action === 'approve'
            ? `Shift assignment #${id} approved.`
            : `Shift assignment #${id} rejected.`
        setSuccessMessage(msg)
        if (action === 'approve') {
          onApproved?.(msg)
        }
      }
      setRejectingKey(null)
    } catch (err) {
      setError(getApiError(err, `Failed to ${action} request.`))
    } finally {
      setSubmittingKey(null)
    }
  }

  const totalCount = submissions.length + updateRequests.length

  return (
    <div className={embedded ? 'w-full space-y-5' : 'w-full p-6 space-y-6'}>
      {embedded ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={loadAll}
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
              Shift Assignment Approval
            </h1>
            <p className="mt-1 text-xs text-[#6b7280]">
              Approve or reject HR shift assignments and shift change requests
            </p>
          </div>

          <button
            type="button"
            onClick={loadAll}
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
            Pending Shift Assignment & Update Requests
          </p>
          <p className="mt-1 text-2xl font-bold text-[#111827]">
            {isLoading ? '...' : totalCount}
          </p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e9f7f0] text-[#058c59]">
          <Users size={18} />
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-[#e5e7eb] bg-white px-6 py-10 text-center text-xs text-[#6b7280]">
          Loading pending shift requests...
        </div>
      ) : totalCount === 0 ? (
        <div className="rounded-xl border border-[#e5e7eb] bg-white px-6 py-10 text-center text-xs text-[#6b7280]">
          No pending shift assignment or update requests right now.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Pending Shift Change Requests (12F) */}
          {updateRequests.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#6b7280]">
                Shift Change Requests ({updateRequests.length})
              </h2>
              {updateRequests.map((item, idx) => {
                const updateId = getUpdateId(item)
                const key = `update-${updateId}`
                const shiftLabel = item.shift?.name || `Shift #${item.shift?.id ?? updateId}`
                const shiftTimings =
                  item.shift?.start_time && item.shift?.end_time
                    ? `${item.shift.start_time} – ${item.shift.end_time}`
                    : ''
                const submitter = getSubmitterLabel(item.submitted_by)
                const timestamp = item.submitted_at ?? item.created_at
                const isBusy = submittingKey === key
                const isRejectOpen = rejectingKey === key

                return (
                  <div
                    key={key || idx}
                    className="rounded-xl border border-[#e5e7eb] bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          {updateId && (
                            <span className="rounded-full bg-[#e9f7f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#058c59]">
                              Update #{updateId}
                            </span>
                          )}
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                            CHANGE SHIFT
                          </span>
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                            {item.status || 'pending'}
                          </span>
                        </div>

                        <h3 className="mt-2 text-sm font-bold text-[#111827]">
                          Requested Shift: {shiftLabel}
                          {shiftTimings && (
                            <span className="ml-2 text-xs font-medium text-[#058c59]">
                              ({shiftTimings})
                            </span>
                          )}
                        </h3>

                        {(submitter || timestamp) && (
                          <p className="mt-0.5 text-xs text-[#6b7280]">
                            {submitter ? `Submitted by ${submitter}` : ''}
                            {submitter && timestamp ? ' · ' : ''}
                            {timestamp ? new Date(timestamp).toLocaleString() : ''}
                          </p>
                        )}
                      </div>

                      {updateId && (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setRejectingKey(isRejectOpen ? null : key)}
                            disabled={isBusy}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                          >
                            <XCircle size={15} />
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => submitDecision('update', updateId, 'approve', '')}
                            disabled={isBusy}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#058c59] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#055e3c] disabled:opacity-60 cursor-pointer"
                          >
                            <CheckCircle2 size={15} />
                            {isBusy ? 'Processing...' : 'Approve'}
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 space-y-3 rounded-lg bg-[#f9fafb] p-3.5 text-xs">
                      {item.reason && (
                        <div>
                          <span className="font-semibold text-[#6b7280]">Reason: </span>
                          <span className="text-[#111827]">{item.reason}</span>
                        </div>
                      )}

                      <ApprovalEmployeeCards
                        employeesList={item.employees ?? []}
                        empIds={item.employee_ids ?? []}
                      />
                    </div>

                    {isRejectOpen && updateId && (
                      <div className="mt-4 rounded-lg border border-red-200 bg-red-50/50 p-4">
                        <label className="block text-xs font-semibold text-[#111827]">
                          Rejection Reason *
                        </label>
                        <textarea
                          rows={2}
                          value={rejectionReasons[key] ?? ''}
                          onChange={(e) =>
                            setRejectionReasons((prev) => ({
                              ...prev,
                              [key]: e.target.value,
                            }))
                          }
                          placeholder="Please continue with the existing shift."
                          className="mt-1.5 w-full rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs text-[#111827] outline-none focus:border-[#058c59]"
                        />
                        <div className="mt-3 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setRejectingKey(null)}
                            className="rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-xs font-semibold text-[#6b7280] hover:bg-slate-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              submitDecision(
                                'update',
                                updateId,
                                'reject',
                                rejectionReasons[key] ?? ''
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

          {/* Pending New Shift Assignments (12E) */}
          {submissions.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#6b7280]">
                New Shift Assignments ({submissions.length})
              </h2>
              {submissions.map((item, idx) => {
                const subId = getSubmissionId(item)
                const key = `assign-${subId}`
                const source = item.proposed_data ?? item
                const shiftLabel =
                  item.shift?.name ||
                  source.shift_name ||
                  `Shift #${source.shift_id ?? item.shift?.id ?? subId}`
                const employeesList = item.employees ?? []
                const empIds = source.employee_ids ?? []
                const deptIds = source.department_ids ?? []
                const secIds = source.section_ids ?? []
                const desigIds = source.designation_ids ?? []
                const shiftTimings =
                  item.shift?.start_time && item.shift?.end_time
                    ? `${item.shift.start_time} – ${item.shift.end_time}`
                    : ''
                const submitter = getSubmitterLabel(item.submitted_by)
                const timestamp = item.submitted_at ?? item.created_at
                const isBusy = submittingKey === key
                const isRejectOpen = rejectingKey === key

                return (
                  <div
                    key={key || idx}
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
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                            {item.status || 'pending'}
                          </span>
                        </div>

                        <h3 className="mt-2 text-sm font-bold text-[#111827]">
                          {shiftLabel}
                          {shiftTimings && (
                            <span className="ml-2 text-xs font-medium text-[#058c59]">
                              ({shiftTimings})
                            </span>
                          )}
                        </h3>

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
                            onClick={() => setRejectingKey(isRejectOpen ? null : key)}
                            disabled={isBusy}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                          >
                            <XCircle size={15} />
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => submitDecision('assign', subId, 'approve', '')}
                            disabled={isBusy}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#058c59] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#055e3c] disabled:opacity-60 cursor-pointer"
                          >
                            <CheckCircle2 size={15} />
                            {isBusy ? 'Processing...' : 'Approve'}
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 space-y-3 rounded-lg bg-[#f9fafb] p-3.5 text-xs">
                      <ApprovalEmployeeCards
                        employeesList={employeesList}
                        empIds={empIds}
                      />

                      {(deptIds.length > 0 || secIds.length > 0 || desigIds.length > 0) && (
                        <div className="grid grid-cols-1 gap-2 border-t border-[#e5e7eb] pt-2.5 sm:grid-cols-3">
                          <div>
                            <span className="font-semibold text-[#6b7280]">
                              Department IDs:{' '}
                            </span>
                            <span className="text-[#111827]">
                              {deptIds.length > 0 ? deptIds.join(', ') : 'All'}
                            </span>
                          </div>
                          <div>
                            <span className="font-semibold text-[#6b7280]">
                              Section IDs:{' '}
                            </span>
                            <span className="text-[#111827]">
                              {secIds.length > 0 ? secIds.join(', ') : 'All'}
                            </span>
                          </div>
                          <div>
                            <span className="font-semibold text-[#6b7280]">
                              Designation IDs:{' '}
                            </span>
                            <span className="text-[#111827]">
                              {desigIds.length > 0 ? desigIds.join(', ') : 'All'}
                            </span>
                          </div>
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
                          value={rejectionReasons[key] ?? ''}
                          onChange={(e) =>
                            setRejectionReasons((prev) => ({
                              ...prev,
                              [key]: e.target.value,
                            }))
                          }
                          placeholder="Employees need to be assigned to a different shift."
                          className="mt-1.5 w-full rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs text-[#111827] outline-none focus:border-[#058c59]"
                        />
                        <div className="mt-3 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setRejectingKey(null)}
                            className="rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-xs font-semibold text-[#6b7280] hover:bg-slate-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              submitDecision(
                                'assign',
                                subId,
                                'reject',
                                rejectionReasons[key] ?? ''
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
      )}
    </div>
  )
}
