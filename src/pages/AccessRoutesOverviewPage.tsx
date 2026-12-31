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
import { Badge } from '../components/ui'
import { getApiError, getStoredRole } from '../services/api'
import {
  getAccessRoutesOverview,
  getPendingDepartmentRoutes,
  getPersonAccessRouteDetails,
  type AccessRoutesOverviewResponse,
  type OverviewPerson,
  type PersonAccessRouteDetails,
  type RouteDetails,
} from '../services/techAdminService'
import RouteApprovalPage from './RouteApprovalPage'

type RouteTabKey = 'overview' | 'approvals'

function describeAccess(person: OverviewPerson): string {
  if (person.all_access_points) return 'All access points'
  const parts: string[] = []
  if (person.primary_route_available) parts.push('Department route')
  if (person.additional_route_count) parts.push(`${person.additional_route_count} extra route(s)`)
  if (person.individual_route_count) parts.push(`${person.individual_route_count} own route(s)`)
  if (person.direct_access_point_count) {
    parts.push(`${person.direct_access_point_count} access point(s)`)
  }
  return parts.join(' · ')
}

function RouteLine({ route, title }: { route: RouteDetails; title: string }) {
  return (
    <div className="space-y-2 rounded-lg border border-[#e5e7eb] bg-slate-50 p-3">
      <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#111827]">
        {title}
        <span className="font-normal text-[#6b7280]">
          Route #{route.route_id} · v{route.version}
        </span>
        {!route.usable && <Badge tone="amber">Not usable now</Badge>}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {route.points.map((point) => (
          <span
            key={point.sequence}
            className={`inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-xs font-medium ${
              point.is_active ? 'text-[#111827]' : 'text-[#9ca3af] line-through'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#058c59]" />
            {point.sequence}. {point.access_point_name}
          </span>
        ))}
      </div>
    </div>
  )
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

  const historyItems = details?.authorization_history ?? []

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
            <p className="text-xs text-[#6b7280]">Users With Access</p>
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
            <p className="text-xs text-[#6b7280]">Users Without Access</p>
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
          {/* Users With Access */}
          <div className="rounded-xl border border-[#e5e7eb] bg-white overflow-hidden">
            <div className="border-b border-[#e5e7eb] px-4 py-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#111827]">
                Users With Access ({withRoutes.length})
              </h2>
            </div>
            {withRoutes.length === 0 ? (
              <p className="p-4 text-xs text-[#6b7280]">
                {isLoading ? 'Loading...' : 'No users have access yet.'}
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
                        {u.role.replaceAll('_', ' ')}
                        {u.department_name ? ` · ${u.department_name}` : ''}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#e9f7f0] border border-[#cdebd9] px-2.5 py-0.5 text-[11px] font-medium text-[#055e3c]">
                      {describeAccess(u)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Users Without Access */}
          <div className="rounded-xl border border-[#e5e7eb] bg-white overflow-hidden">
            <div className="border-b border-[#e5e7eb] px-4 py-3">
              <h2 className="text-sm font-semibold text-[#111827]">
                Users Without Access ({withoutRoutes.length})
              </h2>
            </div>
            {withoutRoutes.length === 0 ? (
              <p className="p-4 text-xs text-[#6b7280]">
                {isLoading ? 'Loading...' : 'All users have access.'}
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
                        {u.role.replaceAll('_', ' ')}
                        {u.department_name ? ` · ${u.department_name}` : ''}
                      </p>
                    </div>
                    <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-medium text-amber-700">
                      {u.no_route_reasons[0]?.message ?? 'No approved route'}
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
                      {details.user.name || `User #${details.user.id}`}
                    </h2>
                    <p className="mt-1 text-xs text-[#6b7280]">
                      {[
                        details.user.role.replaceAll('_', ' '),
                        details.user.department_name,
                        details.user.section_name,
                        details.user.designation_name,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <Badge tone={details.route_summary.has_access ? 'green' : 'amber'}>
                    {details.route_summary.has_access ? 'Has access' : 'No access'}
                  </Badge>
                </div>

                {details.no_route_reasons.length > 0 && (
                  <ul className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
                    {details.no_route_reasons.map((item) => (
                      <li key={item.code}>{item.message}</li>
                    ))}
                  </ul>
                )}

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6b7280]">
                    Routes
                  </h3>
                  {details.primary_department_route && (
                    <RouteLine
                      route={details.primary_department_route}
                      title={`${details.primary_department_route.department_name} (own department)`}
                    />
                  )}
                  {details.additional_department_routes.map((item) => (
                    <RouteLine
                      key={`extra-${item.authorization_id}`}
                      route={item.route}
                      title={`${item.department_name} (extra, ${item.duration})`}
                    />
                  ))}
                  {details.individual_routes.map((route) => (
                    <RouteLine
                      key={`own-${route.route_id}`}
                      route={route}
                      title={`${route.department_name} (given individually)`}
                    />
                  ))}
                  {!details.primary_department_route &&
                    details.additional_department_routes.length === 0 &&
                    details.individual_routes.length === 0 && (
                      <p className="text-xs text-[#6b7280]">No approved route.</p>
                    )}
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6b7280]">
                    {details.route_summary.all_access_points
                      ? `All access points (${details.direct_access_points.length})`
                      : `Access points given directly (${details.direct_access_points.length})`}
                  </h3>
                  {details.direct_access_points.length === 0 ? (
                    <p className="text-xs text-[#6b7280]">None</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {details.direct_access_points.map((point) => (
                        <span
                          key={point.id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#111827]"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 text-[#058c59]" />
                          {point.name}
                        </span>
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
                        const status = String(item.status ?? '')
                        const isApproved = status.toLowerCase() === 'approved'
                        const isRejected = status.toLowerCase() === 'rejected'
                        return (
                          <div
                            key={String(item.authorization_id ?? idx)}
                            className="rounded-lg border border-[#e5e7eb] px-3 py-2.5 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#111827]">
                                Authorization #{String(item.authorization_id ?? idx + 1)}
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
