import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Badge, Notice, PageHeader, StatusBadge, formatDateTime } from '../components/ui'
import { getAccessPoints } from '../services/accessPointService'
import { getApiError, getStoredRole } from '../services/api'
import {
  NO_FILTERS,
  getLiveAttendance,
  getMyAttendanceReport,
  getMyLiveAttendance,
  type LiveRow,
} from '../services/attendanceService'
import { getMyGuestInvitations } from '../services/guestService'
import { getMyLeaveRequests } from '../services/leaveService'
import { getMyRequests, getPendingCounts, type MyRequest } from '../services/requestService'
import { getDepartmentRoutes } from '../services/techAdminService'
import Dashboard from './Dashboard'

interface Tile {
  label: string
  value: number | string
  to?: string
}

const APPROVALS: { key: string; label: string; to: string }[] = [
  { key: 'employees', label: 'New employees', to: '/employees/approval' },
  { key: 'employee_edits', label: 'Employee edits', to: '/employees/edits' },
  { key: 'department_setups', label: 'Departments', to: '/departments/approval' },
  { key: 'shifts', label: 'Shifts', to: '/shifts/approval' },
  { key: 'shift_assignments', label: 'Shift assignments', to: '/shifts/assignments/approval' },
  { key: 'holidays', label: 'Holidays', to: '/holidays/approval' },
  { key: 'leave', label: 'Leave', to: '/leave-approvals' },
  { key: 'guests', label: 'Guests', to: '/guests/approval' },
  {
    key: 'department_authorizations',
    label: 'Department authorizations',
    to: '/department-authorizations',
  },
  { key: 'department_routes', label: 'Routes', to: '/routes/approval' },
  { key: 'access_points', label: 'Access points', to: '/access-points/approval' },
]

function Tiles({ title, tiles }: { title: string; tiles: Tile[] }) {
  return (
    <section className="space-y-2.5">
      <h2 className="text-sm font-bold text-[#111827]">{title}</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {tiles.map((tile) => {
          const body = (
            <>
              <p className="text-xs font-medium text-[#6b7280]">{tile.label}</p>
              <div className="mt-1.5 flex items-end justify-between">
                <p className="text-2xl font-bold text-[#111827]">{tile.value}</p>
                {tile.to && <ArrowRight size={15} className="mb-1 text-[#058c59]" />}
              </div>
            </>
          )
          const className = 'block rounded-xl border border-[#e5e7eb] bg-white px-5 py-4'
          return tile.to ? (
            <Link key={tile.label} to={tile.to} className={`${className} hover:border-[#058c59]`}>
              {body}
            </Link>
          ) : (
            <div key={tile.label} className={className}>{body}</div>
          )
        })}
      </div>
    </section>
  )
}

/** Loads something once and keeps the error text for the page. */
function useLoad<T>(load: () => Promise<T>): { data: T | null; error: string } {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  // `load` is always a function defined outside the component, so it never changes.
  useEffect(() => {
    let active = true
    load()
      .then((result) => {
        if (active) setData(result)
      })
      .catch((err) => {
        if (active) setError(getApiError(err, 'Some of the dashboard could not be loaded.'))
      })
    return () => {
      active = false
    }
  }, [load])
  return { data, error }
}

function attendanceTiles(rows: LiveRow[]): Tile[] {
  const count = (test: (row: LiveRow) => boolean) => rows.filter(test).length
  const to = '/attendance'
  return [
    { label: 'People', value: rows.length, to },
    { label: 'Arrived today', value: count((row) => Boolean(row.first_entry_at)), to },
    { label: 'Not arrived', value: count((row) => row.live_status === 'NOT_ARRIVED'), to },
    { label: 'On leave', value: count((row) => /LEAVE/.test(row.live_status ?? '')), to },
  ]
}

const loadAdminLive = () => getLiveAttendance('admin', NO_FILTERS)
const loadHrLive = () => getLiveAttendance('hr', NO_FILTERS)

function AdminDashboard() {
  const pending = useLoad(getPendingCounts)
  const live = useLoad(loadAdminLive)
  return (
    <>
      <Notice error={pending.error || live.error} />
      {live.data && <Tiles title="Attendance now" tiles={attendanceTiles(live.data)} />}
      {pending.data && (
        <Tiles
          title={`Waiting for your approval (${pending.data.total})`}
          tiles={APPROVALS.map((item) => ({
            label: item.label,
            to: item.to,
            value: pending.data?.counts[item.key] ?? 0,
          }))}
        />
      )}
    </>
  )
}

function RequestList({ requests }: { requests: MyRequest[] }) {
  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-[#111827]">
          Waiting for Admin approval ({requests.length})
        </h2>
        <Link to="/my-requests" className="text-xs font-semibold text-[#058c59]">
          All my requests
        </Link>
      </div>
      <ul className="divide-y divide-[#f1f5f9] rounded-xl border border-[#e5e7eb] bg-white">
        {requests.length === 0 && (
          <li className="px-5 py-6 text-center text-xs text-[#6b7280]">Nothing is waiting.</li>
        )}
        {requests.slice(0, 8).map((item) => (
          <li
            key={`${item.category}-${item.id}`}
            className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs"
          >
            <span>
              <b className="text-[#111827]">{item.category}</b> · {item.subject}
            </span>
            <span className="flex items-center gap-2 text-[#6b7280]">
              {formatDateTime(item.submitted_at)} <StatusBadge status={item.status} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function HrDashboard() {
  const requests = useLoad(getMyRequests)
  const live = useLoad(loadHrLive)
  return (
    <>
      <Notice error={requests.error || live.error} />
      {live.data && <Tiles title="Attendance now" tiles={attendanceTiles(live.data)} />}
      {requests.data && (
        <RequestList requests={requests.data.filter((item) => item.status === 'pending')} />
      )}
    </>
  )
}

function TechAdminDashboard() {
  const points = useLoad(getAccessPoints)
  const routes = useLoad(getDepartmentRoutes)
  const devices = (points.data ?? []).flatMap((point) => Object.values(point.devices))
  const byStatus = (status: string) =>
    (routes.data ?? []).filter((route) => route.approval_status?.toLowerCase() === status).length
  return (
    <>
      <Notice error={points.error || routes.error} />
      {points.data && (
        <Tiles
          title="Access points and devices"
          tiles={[
            {
              label: 'Active access points',
              value: `${points.data.filter((point) => point.is_active).length} of ${points.data.length}`,
              to: '/tech-admin/access-points',
            },
            {
              label: 'Changes waiting for Admin',
              value: points.data.filter((point) => point.pending_change).length,
              to: '/tech-admin/access-points',
            },
            {
              label: 'Paired devices',
              value: devices.filter((device) => device?.paired).length,
              to: '/tech-admin/camera-pairing',
            },
            {
              label: 'Links waiting for a device',
              value: devices.filter((device) => device && !device.paired).length,
              to: '/tech-admin/camera-pairing',
            },
          ]}
        />
      )}
      {routes.data && (
        <Tiles
          title="Department routes"
          tiles={['draft', 'pending', 'approved', 'rejected'].map((status) => ({
            label: status[0].toUpperCase() + status.slice(1),
            value: byStatus(status),
            to: '/tech-admin/department-routes',
          }))}
        />
      )}
    </>
  )
}

const loadMyMonth = () =>
  getMyAttendanceReport({
    period: 'month',
    date: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
  })

function EmployeeDashboard() {
  const live = useLoad(getMyLiveAttendance)
  const month = useLoad(loadMyMonth)
  const leaves = useLoad(getMyLeaveRequests)
  const guests = useLoad(getMyGuestInvitations)
  const summary = month.data?.results[0]?.summary
  const pending = (list: { status: string }[] | null) =>
    (list ?? []).filter((item) => item.status === 'PENDING').length
  return (
    <>
      <Notice error={live.error || month.error || leaves.error || guests.error} />
      {live.data && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#e5e7eb] bg-white px-5 py-4 text-xs">
          <b>Today</b>
          <Badge tone={live.data.first_entry_at ? 'green' : 'gray'}>
            {(live.data.live_status ?? '-').replaceAll('_', ' ').toLowerCase()}
          </Badge>
          <span>Shift: {live.data.shift_name || 'none'}</span>
        </div>
      )}
      {summary && (
        <Tiles
          title="This month"
          tiles={[
            { label: 'Present days', value: summary.present_days, to: '/attendance' },
            { label: 'Half days', value: summary.half_days, to: '/attendance' },
            { label: 'Absent days', value: summary.absent_days, to: '/attendance' },
            { label: 'Leave days', value: summary.leave_days, to: '/attendance' },
          ]}
        />
      )}
      <Tiles
        title="Waiting for Admin approval"
        tiles={[
          { label: 'My leave requests', value: pending(leaves.data), to: '/leave-requests' },
          { label: 'My guests', value: pending(guests.data), to: '/guests' },
        ]}
      />
    </>
  )
}

export default function RoleDashboard() {
  const role = getStoredRole()
  if (role === 'superadmin') return <Dashboard />
  return (
    <div className="w-full space-y-6 p-6">
      <PageHeader title="Dashboard" subtitle="What is happening today" />
      {role === 'admin' && <AdminDashboard />}
      {role === 'hr' && <HrDashboard />}
      {role === 'techadmin' && <TechAdminDashboard />}
      {role === 'employee' && <EmployeeDashboard />}
    </div>
  )
}
