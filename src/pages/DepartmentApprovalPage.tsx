import { useEffect, useState } from 'react'
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getApiError } from '../services/api'
import {
  getAdminPendingTasks,
  reviewDepartmentSetup,
  type DepartmentItem,
  type DesignationItem,
  type PendingTaskItem,
  type SectionItem,
} from '../services/departmentService'

function getTaskId(task: PendingTaskItem): number | string | null {
  return task.submission_id ?? task.id ?? task.object_id ?? null
}

function getSubmitterLabel(task: PendingTaskItem): string {
  const sub = task.submitted_by
  if (!sub) return ''
  if (typeof sub === 'string') return sub
  const fullName = [sub.first_name, sub.last_name].filter(Boolean).join(' ')
  return sub.name || fullName || sub.phone_number || ''
}

function getTaskItems(task: PendingTaskItem): {
  departments: DepartmentItem[]
  sections: SectionItem[]
  designations: DesignationItem[]
} {
  const source = task.proposed_configuration ?? task.payload ?? task.data
  return {
    departments: task.departments ?? source?.departments ?? [],
    sections: task.sections ?? source?.sections ?? [],
    designations: task.designations ?? source?.designations ?? [],
  }
}

interface DepartmentApprovalPageProps {
  embedded?: boolean
  onApproved?: (message: string) => void
  onCountChange?: (count: number) => void
}

export default function DepartmentApprovalPage({
  embedded = false,
  onApproved,
  onCountChange,
}: DepartmentApprovalPageProps) {
  const navigate = useNavigate()
  const [tasks, setTasks] = useState<PendingTaskItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [rejectingId, setRejectingId] = useState<string | null>(null)
  const [rejectionReasons, setRejectionReasons] = useState<
    Record<string, string>
  >({})
  const [activeSubmittingId, setActiveSubmittingId] = useState<string | null>(
    null
  )
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const loadPendingTasks = async () => {
    setIsLoading(true)
    setError('')
    try {
      const list = await getAdminPendingTasks()
      setTasks(list)
      onCountChange?.(list.length)
    } catch (err) {
      setError(getApiError(err, 'Failed to load pending tasks.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let ignore = false

    getAdminPendingTasks()
      .then((list) => {
        if (!ignore) {
          setTasks(list)
          onCountChange?.(list.length)
        }
      })
      .catch((err) => {
        if (!ignore) setError(getApiError(err, 'Failed to load pending tasks.'))
      })
      .finally(() => {
        if (!ignore) setIsLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [onCountChange])

  const submitDecision = async (
    id: string,
    action: 'approve' | 'reject',
    reason: string
  ) => {
    setError('')
    setSuccessMessage('')

    if (!id.trim()) {
      setError('Submission ID is required.')
      return
    }
    if (action === 'reject' && !reason.trim()) {
      setError('Rejection reason is required when rejecting a setup.')
      return
    }

    setActiveSubmittingId(id)
    try {
      await reviewDepartmentSetup(id.trim(), {
        action,
        ...(action === 'reject' ? { rejection_reason: reason.trim() } : {}),
      })

      if (action === 'approve') {
        const msg = `Submission #${id} approved successfully.`
        if (embedded) {
          setTasks((prev) => {
            const next = prev.filter((task) => String(getTaskId(task) ?? '') !== id.trim())
            onCountChange?.(next.length)
            return next
          })
          setSuccessMessage(msg)
          onApproved?.(msg)
          return
        }
        navigate('/departments', {
          state: { message: msg },
        })
        return
      }

      setSuccessMessage(`Submission #${id} rejected.`)
      setRejectingId(null)
      await loadPendingTasks()
    } catch (err) {
      setError(getApiError(err, `Failed to ${action} submission #${id}.`))
    } finally {
      setActiveSubmittingId(null)
    }
  }

  return (
    <div className={embedded ? 'mt-5 w-full' : 'w-full p-6'}>
      {embedded ? (
        <div className="mb-4 flex justify-end">
          <button
            type="button"
            onClick={loadPendingTasks}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d1d5db] bg-white px-3.5 py-2 text-xs font-semibold text-[#374151] hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      ) : (
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
              Department Setup Approval
            </h1>
            <p className="mt-0.5 text-xs text-[#6b7280]">
              Review pending submissions and approve or reject organization setups
            </p>
          </div>

          <button
            type="button"
            onClick={loadPendingTasks}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d1d5db] bg-white px-3.5 py-2 text-xs font-semibold text-[#374151] hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      )}

      {successMessage && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-[#e9f7f0] px-4 py-2.5 text-xs font-medium text-[#04784c]">
          {successMessage}
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-600">
          {error}
        </div>
      )}

      {/* Pending Tasks from /admin/pending-tasks/ */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="rounded-xl border border-[#e5e7eb] bg-white p-8 text-center text-xs text-[#6b7280]">
            Loading pending tasks...
          </div>
        ) : tasks.length === 0 ? (
          <div className="rounded-xl border border-[#e5e7eb] bg-white p-8 text-center text-xs text-[#6b7280]">
            No pending setup submissions right now.
          </div>
        ) : (
          tasks.map((task, idx) => {
            const rawId = getTaskId(task)
            const idStr = rawId !== null ? String(rawId) : ''
            const submitter = getSubmitterLabel(task)
            const submittedAt = task.submitted_at ?? task.created_at
            const { departments, sections, designations } = getTaskItems(task)
            const isRejectOpen = rejectingId === idStr
            const isBusy = activeSubmittingId === idStr

            return (
              <div
                key={idStr || idx}
                className="rounded-xl border border-[#e5e7eb] bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f1f5f9] pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[#e9f7f0] px-2 py-0.5 text-xs font-bold text-[#058c59]">
                        Submission #{idStr || '?'}
                      </span>
                      {task.version_number !== undefined && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-[#4b5563]">
                          v{task.version_number}
                        </span>
                      )}
                      <span className="rounded-full bg-[#fef7e6] px-2.5 py-0.5 text-[11px] font-semibold text-[#d97706]">
                        {task.status || 'Pending'}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-sm font-bold text-[#111827]">
                      {task.title ||
                        task.task_type ||
                        'Department, Section & Designation Setup'}
                    </h2>
                    {(submitter || submittedAt) && (
                      <p className="mt-0.5 text-[11px] text-[#6b7280]">
                        {submitter ? `Submitted by ${submitter}` : ''}
                        {submitter && submittedAt ? ' • ' : ''}
                        {submittedAt
                          ? new Date(submittedAt).toLocaleString()
                          : ''}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy || !idStr}
                      onClick={() =>
                        setRejectingId(isRejectOpen ? null : idStr)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                    >
                      <XCircle size={14} />
                      Reject
                    </button>

                    <button
                      type="button"
                      disabled={isBusy || !idStr}
                      onClick={() => submitDecision(idStr, 'approve', '')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(5,140,89,0.4)] hover:bg-[#04784c] disabled:opacity-60 cursor-pointer"
                    >
                      <CheckCircle2 size={14} />
                      {isBusy ? 'Processing...' : 'Approve'}
                    </button>
                  </div>
                </div>

                {/* Proposed Items Preview */}
                {(departments.length > 0 ||
                  sections.length > 0 ||
                  designations.length > 0) && (
                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="rounded-lg bg-[#f8fafc] p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
                        Departments ({departments.length})
                      </p>
                      <ul className="mt-2 space-y-1.5 text-xs text-[#111827]">
                        {departments.length === 0 ? (
                          <li className="text-[#9ca3af]">None</li>
                        ) : (
                          departments.map((d, i) => (
                            <li key={d.id ?? d.key ?? i}>
                              <span className="font-semibold">{d.name}</span>{' '}
                            </li>
                          ))
                        )}
                      </ul>
                    </div>

                    <div className="rounded-lg bg-[#f8fafc] p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
                        Sections ({sections.length})
                      </p>
                      <ul className="mt-2 space-y-1.5 text-xs text-[#111827]">
                        {sections.length === 0 ? (
                          <li className="text-[#9ca3af]">None</li>
                        ) : (
                          sections.map((s, i) => (
                            <li key={s.id ?? s.key ?? i}>
                              <span className="font-semibold">{s.name}</span>{' '}
                            </li>
                          ))
                        )}
                      </ul>
                    </div>

                    <div className="rounded-lg bg-[#f8fafc] p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
                        Designations ({designations.length})
                      </p>
                      <ul className="mt-2 space-y-1.5 text-xs text-[#111827]">
                        {designations.length === 0 ? (
                          <li className="text-[#9ca3af]">None</li>
                        ) : (
                          designations.map((g, i) => (
                            <li key={g.id ?? g.key ?? i}>
                              <span className="font-semibold">{g.name}</span>{' '}
                            </li>
                          ))
                        )}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Inline Rejection Reason Box */}
                {isRejectOpen && (
                  <div className="mt-4 rounded-lg border border-red-200 bg-red-50/40 p-4">
                    <label
                      htmlFor={`reason-${idStr}`}
                      className="mb-1.5 block text-xs font-medium text-[#374151]"
                    >
                      Rejection Reason
                    </label>
                    <textarea
                      id={`reason-${idStr}`}
                      rows={2}
                      placeholder="Please correct the department configuration and resubmit."
                      value={rejectionReasons[idStr] ?? ''}
                      onChange={(e) =>
                        setRejectionReasons((prev) => ({
                          ...prev,
                          [idStr]: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-xs text-[#111827] outline-none focus:border-red-400"
                    />
                    <div className="mt-2.5 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setRejectingId(null)}
                        className="rounded-lg border border-[#d1d5db] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          submitDecision(
                            idStr,
                            'reject',
                            rejectionReasons[idStr] ?? ''
                          )
                        }
                        className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                      >
                        Confirm Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
