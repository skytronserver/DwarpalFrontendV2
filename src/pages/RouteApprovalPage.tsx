import { useEffect, useState } from 'react'
import { CheckCircle2, RefreshCw, Route, XCircle } from 'lucide-react'
import { getApiError } from '../services/api'
import {
  getPendingDepartmentRoutes,
  reviewDepartmentRoute,
  type DepartmentRouteItem,
} from '../services/techAdminService'

function getRouteId(item: DepartmentRouteItem): string {
  const raw = item.route_id ?? item.id
  return raw !== undefined && raw !== null ? String(raw) : ''
}

interface RouteApprovalPageProps {
  embedded?: boolean
  onApproved?: (message: string) => void
  onCountChange?: (count: number) => void
}

export default function RouteApprovalPage({
  embedded = false,
  onApproved,
  onCountChange,
}: RouteApprovalPageProps) {
  const [routes, setRoutes] = useState<DepartmentRouteItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const [rejectingId, setRejectingId] = useState<string | null>(null)
  const [rejectionReasons, setRejectionReasons] = useState<Record<string, string>>({})
  const [submittingId, setSubmittingId] = useState<string | null>(null)

  const loadRoutes = async () => {
    setIsLoading(true)
    setError('')
    try {
      const list = await getPendingDepartmentRoutes()
      setRoutes(list)
      onCountChange?.(list.length)
    } catch (err) {
      setError(getApiError(err, 'Failed to load pending department routes.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let ignore = false

    getPendingDepartmentRoutes()
      .then((list) => {
        if (!ignore) {
          setRoutes(list)
          onCountChange?.(list.length)
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(getApiError(err, 'Failed to load pending department routes.'))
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
    routeId: string,
    action: 'approve' | 'reject',
    reason: string
  ) => {
    setError('')
    setSuccessMessage('')

    if (action === 'reject' && !reason.trim()) {
      setError('Rejection reason is required when rejecting a route.')
      return
    }

    setSubmittingId(routeId)
    try {
      await reviewDepartmentRoute(
        routeId,
        action === 'approve'
          ? { action: 'approve' }
          : { action: 'reject', rejection_reason: reason.trim() }
      )
      setRoutes((prev) => {
        const next = prev.filter((item) => getRouteId(item) !== routeId)
        onCountChange?.(next.length)
        return next
      })
      setRejectingId(null)
      const msg =
        action === 'approve'
          ? `Department route #${routeId} approved.`
          : `Department route #${routeId} rejected.`
      setSuccessMessage(msg)
      if (action === 'approve') {
        onApproved?.(msg)
      }
    } catch (err) {
      setError(getApiError(err, `Failed to ${action} department route.`))
    } finally {
      setSubmittingId(null)
    }
  }

  return (
    <div className={embedded ? 'w-full space-y-5' : 'w-full p-6 space-y-6'}>
      {embedded ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={loadRoutes}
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
              Department Route Approval
            </h1>
            <p className="mt-1 text-xs text-[#6b7280]">
              Review sequential access point routes submitted by Tech Admin
            </p>
          </div>

          <button
            type="button"
            onClick={loadRoutes}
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
            Pending Department Routes
          </p>
          <p className="mt-1 text-2xl font-bold text-[#111827]">
            {isLoading ? '...' : routes.length}
          </p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e9f7f0] text-[#058c59]">
          <Route size={18} />
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-[#e5e7eb] bg-white px-6 py-10 text-center text-xs text-[#6b7280]">
          Loading pending department routes...
        </div>
      ) : routes.length === 0 ? (
        <div className="rounded-xl border border-[#e5e7eb] bg-white px-6 py-10 text-center text-xs text-[#6b7280]">
          No pending department routes right now.
        </div>
      ) : (
        <div className="space-y-4">
          {routes.map((route, idx) => {
            const routeId = getRouteId(route)
            const deptName =
              route.department_name ||
              (typeof route.department === 'object' && route.department
                ? route.department.name
                : `Department #${route.department_id ?? route.department ?? routeId}`)
            const isBusy = submittingId === routeId
            const isRejectOpen = rejectingId === routeId

            return (
              <div
                key={routeId || idx}
                className="rounded-xl border border-[#e5e7eb] bg-white p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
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
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-amber-700">
                        {route.approval_status || 'pending'}
                      </span>
                    </div>

                    <h2 className="mt-2 text-sm font-bold text-[#111827]">
                      {deptName}
                    </h2>

                    {(route.submitted_by || route.submitted_at) && (
                      <p className="mt-0.5 text-xs text-[#6b7280]">
                        {route.submitted_by ? `Submitted by ${route.submitted_by}` : ''}
                        {route.submitted_by && route.submitted_at ? ' · ' : ''}
                        {route.submitted_at
                          ? new Date(route.submitted_at).toLocaleString()
                          : ''}
                      </p>
                    )}
                  </div>

                  {routeId && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setRejectingId(isRejectOpen ? null : routeId)}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                      >
                        <XCircle size={15} />
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => submitDecision(routeId, 'approve', '')}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#058c59] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#055e3c] disabled:opacity-60 cursor-pointer"
                      >
                        <CheckCircle2 size={15} />
                        {isBusy ? 'Processing...' : 'Approve'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Ordered Access Points Path (highlighting proposed department_gate_id) */}
                <div className="rounded-lg bg-[#f9fafb] p-3.5">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
                    Proposed Sequential Route
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {(route.access_points ?? []).map((ap, stepIdx) => {
                      const isDeptGate = route.department_gate_id === ap.id
                      return (
                        <span
                          key={`${ap.id}-${stepIdx}`}
                          className="inline-flex items-center gap-1.5"
                        >
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-medium ${
                              isDeptGate
                                ? 'border-[#058c59] bg-[#e9f7f0] font-semibold text-[#055e3c]'
                                : 'border-[#e5e7eb] bg-white text-[#111827]'
                            }`}
                          >
                            <span>
                              {ap.sequence ?? stepIdx + 1}. {ap.name}
                            </span>
                            {isDeptGate && (
                              <span className="rounded bg-[#058c59] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                Dept Gate
                              </span>
                            )}
                          </span>
                          {stepIdx < route.access_points.length - 1 && (
                            <span className="text-[#9ca3af]">→</span>
                          )}
                        </span>
                      )
                    })}
                  </div>
                </div>

                {isRejectOpen && routeId && (
                  <div className="rounded-lg border border-red-200 bg-red-50/50 p-4">
                    <label className="block text-xs font-semibold text-[#111827]">
                      Rejection Reason *
                    </label>
                    <textarea
                      rows={2}
                      value={rejectionReasons[routeId] ?? ''}
                      onChange={(e) =>
                        setRejectionReasons((prev) => ({
                          ...prev,
                          [routeId]: e.target.value,
                        }))
                      }
                      placeholder="The department access route requires correction."
                      className="mt-1.5 w-full rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs text-[#111827] outline-none focus:border-[#058c59]"
                    />
                    <div className="mt-3 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setRejectingId(null)}
                        className="rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-xs font-semibold text-[#6b7280] hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          submitDecision(
                            routeId,
                            'reject',
                            rejectionReasons[routeId] ?? ''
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
  )
}
