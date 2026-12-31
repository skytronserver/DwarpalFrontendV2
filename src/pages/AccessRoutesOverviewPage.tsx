import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  RefreshCw,
  Route,
  ShieldCheck,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react'
import { getApiError, getStoredRole } from '../services/api'
import {
  getAccessRoutesOverview,
  getPendingDepartmentRoutes,
  getPersonAccessRouteDetails,
  type AccessPointItem,
  type AccessRoutesOverviewResponse,
  type PersonAccessRouteDetails,
} from '../services/techAdminService'
import RouteApprovalPage from './RouteApprovalPage'

type RouteTabKey = 'overview' | 'approvals'

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function asArray(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.filter((item): item is Record<string, unknown> => asRecord(item) !== null)
    : []
}

function getDisplayName(details: PersonAccessRouteDetails): string {
  const userObj = asRecord(details.user)
  const full =
    details.employee_name ||
    details.name ||
    (userObj?.name as string | undefined) ||
    `${details.first_name ?? userObj?.first_name ?? ''} ${details.last_name ?? userObj?.last_name ?? ''}`.trim()
  return full || `User #${details.id ?? userObj?.id ?? ''}`
}

export default function AccessRoutesOverviewPage({
  initialTab = 'overview',
}: {
  initialTab?: RouteTabKey
}) {
  const role = getStoredRole()
  const isAdmin = role === 'admin'
  const isAuthorized = role === 'admin' || role === 'techadmin'
  const [activeTab, setActiveTab] = useState<RouteTabKey>(() =>
    isAdmin && initialTab === 'approvals' ? 'approvals' : 'overview'
  )
  const [pendingCount, setPendingCount] = useState(0)
  const [overview, setOverview] = useState<AccessRoutesOverviewResponse | null>(null)
  const [isLoading, setIsLoading] = useState(isAuthorized)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const [selectedUserId, setSelectedUserId] = useState<number | null>(null)
  const [details, setDetails] = useState<PersonAccessRouteDetails | null>(null)
  const [isLoadingDetails, setIsLoadingDetails] = useState(false)
  const [detailsError, setDetailsError] = useState('')

  const loadOverview = async () => {
    setIsLoading(true)
    setError('')
    try {
      const data = await getAccessRoutesOverview()
      setOverview(data)
    } catch (err) {
      setError(getApiError(err, 'Failed to load access routes overview.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!isAuthorized) {
      return
    }

    let ignore = false

    Promise.all([
      getAccessRoutesOverview(),
      isAdmin ? getPendingDepartmentRoutes().catch(() => []) : Promise.resolve([]),
    ])
      .then(([data, pendingList]) => {
        if (ignore) return
        setOverview(data)
        if (isAdmin) {
          setPendingCount(pendingList.length)
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(getApiError(err, 'Failed to load access routes overview.'))
        }
      })
      .finally(() => {
        if (!ignore) setIsLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [isAuthorized, isAdmin])

  const handleSelectUser = async (userId: number) => {
    setSelectedUserId(userId)
    setDetails(null)
    setDetailsError('')
    setIsLoadingDetails(true)

    try {
      const res = await getPersonAccessRouteDetails(userId)
      setDetails(res)
    } catch (err) {
      setDetailsError(getApiError(err, 'Failed to load user access route details.'))
    } finally {
      setIsLoadingDetails(false)
    }
  }

  const withRoutes = overview?.users_with_routes ?? []
  const withoutRoutes = overview?.users_without_routes ?? []

  const userRecord = details ? asRecord(details.user) : null
  const orderedAps: AccessPointItem[] = details
    ? ((details.ordered_access_points ??
        details.access_points ??
        []) as AccessPointItem[])
    : []
  const additionalAuths = details
    ? asArray(details.additional_department_authorizations)
    : []
  const historyItems = details ? asArray(details.authorization_history) : []

  return (
    <div className="w-full p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
            Access Routes Overview
          </h1>
          <p className="mt-1 text-xs text-[#6b7280]">
            View organization-wide route coverage and inspect each user&apos;s access path
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeTab === 'overview' && (
            <button
              type="button"
              onClick={loadOverview}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          )}

          {isAdmin && (
            <div className="inline-flex rounded-lg border border-[#e5e7eb] bg-white p-1">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'overview'
                    ? 'bg-[#e9f7f0] text-[#058c59]'
                    : 'text-[#6b7280] hover:text-[#111827]'
                }`}
              >
                Routes Overview
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('approvals')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'approvals'
                    ? 'bg-[#e9f7f0] text-[#058c59]'
                    : 'text-[#6b7280] hover:text-[#111827]'
                }`}
              >
                Route Approvals ({pendingCount})
              </button>
            </div>
          )}
        </div>
      </div>

      {successMessage && activeTab === 'overview' && (
        <div className="rounded-lg border border-[#058c59]/25 bg-[#e9f7f0] px-4 py-3 text-xs font-medium text-[#055e3c]">
          {successMessage}
        </div>
      )}

      {!isAuthorized && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          Only Admin and Tech Admin can view the organization route overview.
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {!isAuthorized && (
        <div className="rounded-xl border border-[#e5e7eb] bg-white p-8 text-center text-xs text-[#6b7280]">
          This page is not available for your role.
        </div>
      )}

      {isAuthorized && isAdmin && activeTab === 'approvals' && (
        <RouteApprovalPage
          embedded
          onCountChange={setPendingCount}
          onApproved={(msg) => {
            setSuccessMessage(msg)
            void loadOverview()
          }}
        />
      )}

      {isAuthorized && activeTab === 'overview' && (
        <>
      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#e5e7eb] bg-white p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#6b7280]">Total Users</p>
            <p className="mt-1 text-2xl font-bold text-[#111827]">
              {overview?.total_users ?? 0}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e9f7f0] text-[#058c59]">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-xl border border-[#e5e7eb] bg-white p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#6b7280]">Users With Routes</p>
            <p className="mt-1 text-2xl font-bold text-[#058c59]">
              {withRoutes.length}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e9f7f0] text-[#058c59]">
            <UserCheck className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-xl border border-[#e5e7eb] bg-white p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#6b7280]">Users Without Routes</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">
              {withoutRoutes.length}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <Route className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Main Grid: Lists (left) + Selected User Details (right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: User Lists */}
        <div className="lg:col-span-5 space-y-5">
          {/* Users With Routes */}
          <div className="rounded-xl border border-[#e5e7eb] bg-white overflow-hidden">
            <div className="border-b border-[#e5e7eb] px-4 py-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#111827]">
                Users With Routes ({withRoutes.length})
              </h2>
            </div>
            {withRoutes.length === 0 ? (
              <p className="p-4 text-xs text-[#6b7280]">
                {isLoading ? 'Loading...' : 'No users have configured routes yet.'}
              </p>
            ) : (
              <div className="divide-y divide-[#e5e7eb]">
                {withRoutes.map((u) => (
                  <button
                    key={u.user_id}
                    type="button"
                    onClick={() => handleSelectUser(u.user_id)}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      selectedUserId === u.user_id
                        ? 'bg-[#e9f7f0]'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#111827]">
                        {u.name || `User #${u.user_id}`}
                      </p>
                      <p className="text-[11px] text-[#6b7280]">
                        User ID: #{u.user_id}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#e9f7f0] border border-[#cdebd9] px-2.5 py-0.5 text-[11px] font-medium text-[#055e3c]">
                      +{u.additional_route_count ?? 0} extra route(s)
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Users Without Routes */}
          <div className="rounded-xl border border-[#e5e7eb] bg-white overflow-hidden">
            <div className="border-b border-[#e5e7eb] px-4 py-3">
              <h2 className="text-sm font-semibold text-[#111827]">
                Users Without Routes ({withoutRoutes.length})
              </h2>
            </div>
            {withoutRoutes.length === 0 ? (
              <p className="p-4 text-xs text-[#6b7280]">
                {isLoading ? 'Loading...' : 'All users have routes.'}
              </p>
            ) : (
              <div className="divide-y divide-[#e5e7eb]">
                {withoutRoutes.map((u) => (
                  <button
                    key={u.user_id}
                    type="button"
                    onClick={() => handleSelectUser(u.user_id)}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      selectedUserId === u.user_id
                        ? 'bg-[#e9f7f0]'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#111827]">
                        {u.name || `User #${u.user_id}`}
                      </p>
                      <p className="text-[11px] text-[#6b7280]">
                        User ID: #{u.user_id}
                      </p>
                    </div>
                    <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-medium text-amber-700">
                      {u.reason || 'NO_ROUTE'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Selected Employee Route Details (18K) */}
        <div className="lg:col-span-7">
          <div className="rounded-xl border border-[#e5e7eb] bg-white p-5 space-y-5">
            {!selectedUserId ? (
              <div className="py-16 text-center text-xs text-[#6b7280]">
                Select any user on the left to inspect their access route details and history.
              </div>
            ) : isLoadingDetails ? (
              <div className="py-16 text-center text-xs text-[#6b7280]">
                Loading details for User #{selectedUserId}...
              </div>
            ) : detailsError ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                {detailsError}
              </div>
            ) : details ? (
              <>
                {/* Employee Summary */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e5e7eb] pb-4">
                  <div>
                    <h2 className="text-base font-bold text-[#111827]">
                      {getDisplayName(details)}
                    </h2>
                    <p className="mt-1 text-xs text-[#6b7280]">
                      User ID #{String(details.id ?? userRecord?.id ?? selectedUserId)}
                      {userRecord?.role ? ` · ${String(userRecord.role)}` : ''}
                      {userRecord?.department_id
                        ? ` · Dept #${String(userRecord.department_id)}`
                        : ''}
                    </p>
                  </div>
                  {Boolean(
                    userRecord?.employee_approval_status ||
                      details.employee_approval_status
                  ) && (
                    <span className="rounded-full bg-[#e9f7f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#055e3c]">
                      {String(
                        userRecord?.employee_approval_status ??
                          details.employee_approval_status
                      )}
                    </span>
                  )}
                </div>

                {/* Primary Route */}
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6b7280]">
                    Primary Route
                  </h3>
                  {details.primary_route ? (
                    <pre className="rounded-lg bg-slate-50 border border-[#e5e7eb] p-3 text-xs text-[#111827] overflow-x-auto">
                      {JSON.stringify(details.primary_route, null, 2)}
                    </pre>
                  ) : (
                    <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      No active primary department route assigned.
                    </p>
                  )}
                </div>

                {/* Additional Department Authorizations */}
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6b7280]">
                    Additional Department Authorizations ({additionalAuths.length})
                  </h3>
                  {additionalAuths.length === 0 ? (
                    <p className="text-xs text-[#6b7280]">None</p>
                  ) : (
                    <div className="space-y-2">
                      {additionalAuths.map((auth, idx) => (
                        <div
                          key={String(auth.id ?? idx)}
                          className="rounded-lg border border-[#e5e7eb] bg-slate-50 px-3 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2"
                        >
                          <span className="font-semibold text-[#111827]">
                            {String(
                              auth.department_name ??
                                auth.department ??
                                `Authorization #${String(auth.id ?? idx + 1)}`
                            )}
                          </span>
                          <span className="text-[#6b7280]">
                            Route #{String(auth.route_id ?? auth.route ?? '-')} ·{' '}
                            {String(auth.authorization_type ?? auth.type ?? 'Active')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Ordered Access Points */}
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6b7280]">
                    Ordered Access Points ({orderedAps.length})
                  </h3>
                  {orderedAps.length === 0 ? (
                    <p className="text-xs text-[#6b7280]">No access points assigned.</p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {orderedAps.map((ap, index) => (
                        <div
                          key={`${ap.id}-${index}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#111827]"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 text-[#058c59]" />
                          <span>
                            {ap.sequence ?? index + 1}. {ap.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Authorization History */}
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6b7280]">
                    Authorization History ({historyItems.length})
                  </h3>
                  {historyItems.length === 0 ? (
                    <p className="text-xs text-[#6b7280]">No authorization history.</p>
                  ) : (
                    <div className="space-y-2">
                      {historyItems.map((item, idx) => {
                        const status = String(item.status ?? item.approval_status ?? '')
                        const isApproved = status.toLowerCase() === 'approved'
                        const isRejected = status.toLowerCase() === 'rejected'
                        return (
                          <div
                            key={String(item.id ?? idx)}
                            className="rounded-lg border border-[#e5e7eb] px-3 py-2.5 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#111827]">
                                Authorization #{String(item.id ?? idx + 1)}
                                {item.department_name
                                  ? ` · ${String(item.department_name)}`
                                  : ''}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                  isApproved
                                    ? 'bg-[#e9f7f0] text-[#055e3c]'
                                    : isRejected
                                      ? 'bg-red-50 text-red-700'
                                      : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {isApproved && <CheckCircle2 className="h-3 w-3" />}
                                {isRejected && <XCircle className="h-3 w-3" />}
                                {status || 'Pending'}
                              </span>
                            </div>
                            {Boolean(item.rejection_reason) && (
                              <p className="text-red-600">
                                Reason: {String(item.rejection_reason)}
                              </p>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  )
}
