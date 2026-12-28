import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { getApiError, getStoredRole } from '../services/api'
import {
  fetchAdminAttendanceReport,
  fetchAdminLiveAttendance,
  fetchHrAttendanceReport,
  fetchHrLiveAttendance,
  fetchHrEmployeeLiveAttendance,
  fetchMyAttendanceReport,
  fetchMyLiveAttendance,
  fetchUserLiveAttendance,
} from '../services/attendanceService'

type Tab = 'report' | 'live'

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function extractRows(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is Record<string, unknown> => asRecord(item) !== null)
  }

  const record = asRecord(value)
  if (!record) return []

  for (const key of ['results', 'data', 'users', 'employees', 'attendance']) {
    const rows = record[key]
    if (Array.isArray(rows)) {
      return rows.filter((item): item is Record<string, unknown> => asRecord(item) !== null)
    }
    if (asRecord(rows)) {
      return [asRecord(rows) as Record<string, unknown>]
    }
  }
  return [record]
}

function humanize(value: string): string {
  return value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function extractLiveRows(value: unknown): Record<string, unknown>[] {
  const containers = extractRows(value)
  const rows: Record<string, unknown>[] = []

  containers.forEach((container) => {
    const nested = container.daily_records
    if (Array.isArray(nested)) {
      nested.forEach((item) => {
        const record = asRecord(item)
        if (record) {
          rows.push({
            employee_name:
              container.employee_name ?? container.name ?? container.user_name ?? '',
            department_name:
              record.department_name ?? container.department_name ?? '',
            ...container,
            ...record,
            daily_records: undefined,
          })
        }
      })
      return
    }

    if (!Object.keys(container).every((key) => key === 'daily_records')) {
      rows.push(container)
    }
  })

  return rows
}

function valueFor(row: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && row[key] !== '') return row[key]
  }
  return '-'
}

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '-'
  if (typeof value === 'object') return '-'
  return String(value)
}

function StatusBadge({ status }: { status: unknown }) {
  const text = displayValue(status)
  const normalized = text.toLowerCase()
  const classes = normalized.includes('leave') || normalized.includes('absent')
    ? 'bg-red-50 text-red-700'
    : normalized.includes('on_leave') || normalized.includes('not arrived')
      ? 'bg-amber-50 text-amber-700'
      : 'bg-emerald-50 text-emerald-700'

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${classes}`}>
      {text.replaceAll('_', ' ')}
    </span>
  )
}

export default function AttendancePage() {
  const role = getStoredRole()
  const [tab, setTab] = useState<Tab>('report')
  const [data, setData] = useState<unknown>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [userId, setUserId] = useState('')

  const load = async (liveUserId?: string) => {
    setIsLoading(true)
    setError('')
    try {
      if (tab === 'report') {
        if (role === 'admin') setData(await fetchAdminAttendanceReport())
        else if (role === 'hr') setData(await fetchHrAttendanceReport())
        else setData(await fetchMyAttendanceReport())
      } else if (liveUserId) {
        setData(
          role === 'hr'
            ? await fetchHrEmployeeLiveAttendance(liveUserId)
            : await fetchUserLiveAttendance(liveUserId)
        )
      } else if (role === 'admin') {
        setData(await fetchAdminLiveAttendance())
      } else if (role === 'hr') {
        setData(await fetchHrLiveAttendance())
      } else {
        setData(await fetchMyLiveAttendance())
      }
    } catch (err) {
      setError(getApiError(err, 'Failed to load attendance data.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // Loading is driven by the active tab and role.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, role])

  const reportRows = extractRows(data)
  const liveRows = extractLiveRows(data)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Attendance</h1>
        <p className="mt-1 text-sm text-[#6b7280]">
          View attendance reports and live status.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-b border-[#e5e7eb]">
        {(['report', 'live'] as Tab[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`border-b-2 px-3 py-2 text-sm font-medium capitalize ${
              tab === item
                ? 'border-[#058c59] text-[#058c59]'
                : 'border-transparent text-[#6b7280]'
            }`}
          >
            {item === 'report' ? 'Attendance Report' : 'Live Attendance'}
          </button>
        ))}
        <button
          type="button"
          onClick={() => void load()}
          className="ml-auto mb-2 flex items-center gap-2 rounded-md border border-[#d1d5db] px-3 py-1.5 text-sm"
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {tab === 'live' && (role === 'admin' || role === 'hr') && (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (userId.trim()) void load(userId.trim())
          }}
          className="flex items-end gap-2"
        >
          <label className="text-sm text-[#374151]">
            User ID
            <input
              value={userId}
              onChange={(event) => setUserId(event.target.value)}
              className="mt-1 block rounded-md border border-[#d1d5db] px-3 py-2"
            />
          </label>
          <button
            type="submit"
            className="rounded-md bg-[#058c59] px-4 py-2 text-sm text-white"
          >
            View user
          </button>
        </form>
      )}

      {isLoading && <p className="text-sm text-[#6b7280]">Loading...</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

      {!isLoading && !error && tab === 'report' && (
        reportRows.length > 0 ? (
          <div className="grid gap-4">
            {reportRows.map((row, index) => {
              const summary = asRecord(row.summary)
              return (
                <section key={index} className="rounded-xl border border-[#e5e7eb] bg-white p-5">
                  <div className="mb-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#6b7280]">
                      Department
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-[#111827]">
                      {displayValue(row.department_name ?? row.department)}
                    </h2>
                  </div>

                  {summary ? (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {Object.entries(summary).map(([key, value]) => (
                        <div key={key} className="rounded-lg bg-[#f8fafc] px-4 py-3">
                          <p className="text-xs text-[#6b7280]">{humanize(key)}</p>
                          <p className="mt-1 text-lg font-semibold text-[#111827]">
                            {displayValue(value)}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {Object.entries(row)
                        .filter(([, value]) => typeof value !== 'object')
                        .map(([key, value]) => (
                          <div key={key} className="rounded-lg bg-[#f8fafc] px-4 py-3">
                            <p className="text-xs text-[#6b7280]">{humanize(key)}</p>
                            <p className="mt-1 text-lg font-semibold text-[#111827]">
                              {displayValue(value)}
                            </p>
                          </div>
                        ))}
                    </div>
                  )}
                </section>
              )
            })}
          </div>
        ) : (
          <p className="text-sm text-[#6b7280]">No attendance report data returned.</p>
        )
      )}

      {!isLoading && !error && tab === 'live' && (
        liveRows.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border border-[#e5e7eb] bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-[#f8fafc] text-[#374151]">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Shift</th>
                  <th className="px-4 py-3">First Entry</th>
                  <th className="px-4 py-3">Final Exit</th>
                </tr>
              </thead>
              <tbody>
                {liveRows.map((row, index) => (
                  <tr key={index} className="border-t border-[#e5e7eb]">
                    <td className="whitespace-nowrap px-4 py-3">
                      {displayValue(valueFor(row, ['attendance_date', 'date']))}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {displayValue(valueFor(row, ['employee_name', 'name', 'user_name']))}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={valueFor(row, ['status', 'live_status', 'recorded_status'])} />
                    </td>
                    <td className="px-4 py-3">
                      {displayValue(valueFor(row, ['department_name', 'department']))}
                    </td>
                    <td className="px-4 py-3">
                      {displayValue(valueFor(row, ['shift_name', 'shift']))}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {displayValue(valueFor(row, ['first_entry_at', 'first_entry']))}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {displayValue(valueFor(row, ['final_exit_at', 'final_exit']))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-[#6b7280]">No live attendance data returned.</p>
        )
      )}
    </div>
  )
}
