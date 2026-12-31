import { useCallback, useEffect, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import {
  Badge,
  Modal,
  Notice,
  PageHeader,
  Tabs,
  inputClass,
  plainButton,
  primaryButton,
  smallButton,
} from '../components/ui'
import { getApiError, getStoredRole } from '../services/api'
import {
  NO_FILTERS,
  REPORT_PERIODS,
  downloadAttendance,
  getAttendanceReport,
  getDayAttendance,
  getLiveAttendance,
  getMyAttendanceReport,
  getMyLiveAttendance,
  type AttendanceFilters,
  type AttendanceReport,
  type AttendanceSummary,
  type DayRecord,
  type LiveRow,
  type ReportPeriod,
  type ReportRow,
} from '../services/attendanceService'
import {
  getDepartmentsStructure,
  type ApprovedStructureResponse,
} from '../services/departmentService'
import { getShifts, type ShiftItem } from '../services/shiftService'

type TabKey = 'live' | 'report' | 'my'

const SUMMARY_FIELDS: { key: keyof AttendanceSummary; label: string }[] = [
  { key: 'present_days', label: 'Present' },
  { key: 'half_days', label: 'Half day' },
  { key: 'absent_days', label: 'Absent' },
  { key: 'incomplete_days', label: 'Incomplete' },
  { key: 'forced_exit_days', label: 'Forced exit' },
  { key: 'leave_days', label: 'Leave' },
  { key: 'holiday_days', label: 'Holiday' },
  { key: 'late_days', label: 'Late' },
  { key: 'overtime_days', label: 'Overtime' },
]

/** Today in India, where shifts are defined, whatever the computer's own time zone is. */
function today(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}

function clock(value: string | null): string {
  if (!value) return '-'
  return new Date(value).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function Status({ value }: { value: string | null }) {
  const text = (value ?? '').replaceAll('_', ' ').toLowerCase()
  if (!text) return <>-</>
  const tone = /absent|not arrived/.test(text)
    ? 'red'
    : /half|incomplete|exit|leave|idle/.test(text)
      ? 'amber'
      : /present|working|transit/.test(text)
        ? 'green'
        : 'gray'
  return <Badge tone={tone}>{text[0].toUpperCase() + text.slice(1)}</Badge>
}

function ExitCell({ row }: { row: { final_exit_at: string | null; is_forced_exit?: boolean } }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      {clock(row.final_exit_at)}
      {row.is_forced_exit && <Badge tone="amber">Forced exit</Badge>}
    </span>
  )
}

function SummaryCards({ summary }: { summary: AttendanceSummary }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {SUMMARY_FIELDS.map(({ key, label }) => (
        <div key={key} className="rounded-xl border border-[#e5e7eb] bg-white px-4 py-3">
          <p className="text-xs text-[#6b7280]">{label}</p>
          <p className="mt-1 text-lg font-bold text-[#111827]">{summary[key] ?? 0}</p>
        </div>
      ))}
    </div>
  )
}

function DayTable({ days }: { days: DayRecord[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[#e5e7eb] bg-white">
      <table className="min-w-full text-left text-xs">
        <thead className="bg-[#f8fafc] text-[#374151]">
          <tr>
            {['Date', 'Status', 'Shift', 'First entry', 'Final exit'].map((title) => (
              <th key={title} className="px-4 py-3 font-semibold">{title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...days].reverse().map((day) => (
            <tr key={day.attendance_date} className="border-t border-[#e5e7eb]">
              <td className="whitespace-nowrap px-4 py-2.5">{day.attendance_date}</td>
              <td className="px-4 py-2.5"><Status value={day.status} /></td>
              <td className="px-4 py-2.5">{day.shift_name || '-'}</td>
              <td className="px-4 py-2.5">{clock(day.first_entry_at)}</td>
              <td className="px-4 py-2.5"><ExitCell row={day} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function FilterBar({
  filters,
  onChange,
}: {
  filters: AttendanceFilters
  onChange: (filters: AttendanceFilters) => void
}) {
  const [structure, setStructure] = useState<ApprovedStructureResponse>({})
  const [shifts, setShifts] = useState<ShiftItem[]>([])
  const [name, setName] = useState(filters.name)

  useEffect(() => {
    getDepartmentsStructure().then(setStructure).catch(() => undefined)
    getShifts(true).then(setShifts).catch(() => undefined)
  }, [])

  // Search a moment after typing stops.
  useEffect(() => {
    if (name === filters.name) return
    const timer = window.setTimeout(() => onChange({ ...filters, name }), 400)
    return () => window.clearTimeout(timer)
  }, [name, filters, onChange])

  const sections = (structure.sections ?? []).filter(
    (item) => !filters.department_id || String(item.department?.id) === filters.department_id
  )
  const lists: { key: keyof AttendanceFilters; label: string; items: { id?: number; name: string }[] }[] = [
    { key: 'department_id', label: 'Department', items: structure.departments ?? [] },
    { key: 'section_id', label: 'Section', items: sections },
    { key: 'designation_id', label: 'Designation', items: structure.designations ?? [] },
    { key: 'shift_id', label: 'Shift', items: shifts },
  ]

  return (
    <>
      <label className="text-xs font-medium text-[#374151]">
        Name
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Search name or code"
          className={`mt-1 ${inputClass}`}
        />
      </label>
      {lists.map((list) => (
        <label key={list.key} className="text-xs font-medium text-[#374151]">
          {list.label}
          <select
            value={filters[list.key]}
            onChange={(event) =>
              onChange({
                ...filters,
                [list.key]: event.target.value,
                ...(list.key === 'department_id' ? { section_id: '' } : {}),
              })
            }
            className={`mt-1 ${inputClass}`}
          >
            <option value="">All</option>
            {list.items.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>
      ))}
    </>
  )
}

function DateInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="text-xs font-medium text-[#374151]">
      Date
      <input
        type="date"
        required
        max={today()}
        value={value}
        onChange={(event) => event.target.value && onChange(event.target.value)}
        className={`mt-1 ${inputClass}`}
      />
    </label>
  )
}

function PeriodSelect({
  value,
  onChange,
}: {
  value: ReportPeriod
  onChange: (value: ReportPeriod) => void
}) {
  return (
    <label className="text-xs font-medium text-[#374151]">
      Period
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as ReportPeriod)}
        className={`mt-1 ${inputClass}`}
      >
        {REPORT_PERIODS.map((item) => (
          <option key={item.value} value={item.value}>{item.label}</option>
        ))}
      </select>
    </label>
  )
}

function Toolbar({
  onRefresh,
  onDownload,
}: {
  onRefresh: () => void
  onDownload: () => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={onRefresh} className={plainButton}>
        <RefreshCw size={14} /> Refresh
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setBusy(true)
          void onDownload().finally(() => setBusy(false))
        }}
        className={primaryButton}
      >
        <Download size={14} /> {busy ? 'Preparing...' : 'Download Excel'}
      </button>
    </div>
  )
}

function LiveTab() {
  const role = getStoredRole()
  const [filters, setFilters] = useState(NO_FILTERS)
  const [date, setDate] = useState(today)
  const [rows, setRows] = useState<LiveRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let active = true
    const isToday = date === today()
    const read = () =>
      (isToday ? getLiveAttendance(role, filters) : getDayAttendance(role, filters, date))
        .then((list) => {
          if (!active) return
          setRows(list)
          setError('')
        })
        .catch((err) => {
          if (active) setError(getApiError(err, 'Failed to load attendance.'))
        })
        .finally(() => {
          if (active) setIsLoading(false)
        })
    void read()
    const timer = isToday ? window.setInterval(() => void read(), 30000) : 0
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [role, filters, date, reload])

  const download = async () => {
    try {
      await downloadAttendance(role, { ...filters, period: 'day', date })
    } catch (err) {
      setError(getApiError(err, 'Failed to download the report.'))
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-xl border border-[#e5e7eb] bg-white p-4 sm:grid-cols-3 lg:grid-cols-6">
        <FilterBar filters={filters} onChange={setFilters} />
        <DateInput value={date} onChange={setDate} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#6b7280]">
          {isLoading ? 'Loading...' : `${rows.length} people · ${date}`}
        </p>
        <Toolbar onRefresh={() => setReload((value) => value + 1)} onDownload={download} />
      </div>
      <Notice error={error} />
      <div className="overflow-x-auto rounded-xl border border-[#e5e7eb] bg-white">
        <table className="min-w-full text-left text-xs">
          <thead className="bg-[#f8fafc] text-[#374151]">
            <tr>
              {['Name', 'Department', 'Section', 'Designation', 'Shift', 'Status', 'First entry', 'Final exit'].map(
                (title) => (
                  <th key={title} className="whitespace-nowrap px-4 py-3 font-semibold">{title}</th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {!isLoading && rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-[#6b7280]">
                  Nobody matches these filters.
                </td>
              </tr>
            )}
            {rows.map((row) => (
              <tr key={row.user_id} className="border-t border-[#e5e7eb]">
                <td className="px-4 py-3">
                  <p className="font-semibold text-[#111827]">{row.user_name}</p>
                  <p className="text-[11px] text-[#6b7280]">{row.employee_code}</p>
                </td>
                <td className="px-4 py-3">{row.department_name || '-'}</td>
                <td className="px-4 py-3">{row.section_name || '-'}</td>
                <td className="px-4 py-3">{row.designation_name || '-'}</td>
                <td className="px-4 py-3">{row.shift_name || '-'}</td>
                <td className="px-4 py-3">
                  <Status value={row.live_status ?? row.attendance_status} />
                </td>
                <td className="whitespace-nowrap px-4 py-3">{clock(row.first_entry_at)}</td>
                <td className="px-4 py-3"><ExitCell row={row} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function ReportTab() {
  const role = getStoredRole()
  const [filters, setFilters] = useState(NO_FILTERS)
  const [period, setPeriod] = useState<ReportPeriod>('month')
  const [date, setDate] = useState(today)
  const [report, setReport] = useState<AttendanceReport | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [person, setPerson] = useState<ReportRow | null>(null)

  useEffect(() => {
    let active = true
    getAttendanceReport(role, { ...filters, period, date, include_days: false })
      .then((data) => {
        if (!active) return
        setReport(data)
        setError('')
      })
      .catch((err) => {
        if (active) setError(getApiError(err, 'Failed to load the report.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [role, filters, period, date, reload])

  const openPerson = async (row: ReportRow) => {
    try {
      const data = await getAttendanceReport(role, { period, date, employee_id: row.user_id })
      setPerson(data.results[0] ?? null)
    } catch (err) {
      setError(getApiError(err, 'Failed to load the days.'))
    }
  }

  const download = async () => {
    try {
      await downloadAttendance(role, { ...filters, period, date })
    } catch (err) {
      setError(getApiError(err, 'Failed to download the report.'))
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-xl border border-[#e5e7eb] bg-white p-4 sm:grid-cols-3 lg:grid-cols-7">
        <PeriodSelect value={period} onChange={setPeriod} />
        <DateInput value={date} onChange={setDate} />
        <FilterBar filters={filters} onChange={setFilters} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#6b7280]">
          {isLoading || !report
            ? 'Loading...'
            : `${report.period.start_date} to ${report.period.end_date} · ${report.results.length} people`}
        </p>
        <Toolbar onRefresh={() => setReload((value) => value + 1)} onDownload={download} />
      </div>
      <Notice error={error} />
      {report && (
        <>
          <SummaryCards summary={report.summary} />
          <div className="overflow-x-auto rounded-xl border border-[#e5e7eb] bg-white">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-[#f8fafc] text-[#374151]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  {SUMMARY_FIELDS.map((field) => (
                    <th key={field.key} className="whitespace-nowrap px-3 py-3 font-semibold">
                      {field.label}
                    </th>
                  ))}
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {report.results.length === 0 && (
                  <tr>
                    <td
                      colSpan={SUMMARY_FIELDS.length + 3}
                      className="px-4 py-8 text-center text-[#6b7280]"
                    >
                      Nobody matches these filters.
                    </td>
                  </tr>
                )}
                {report.results.map((row) => (
                  <tr key={row.user_id} className="border-t border-[#e5e7eb]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#111827]">{row.user_name}</p>
                      <p className="text-[11px] text-[#6b7280]">
                        {[row.employee_code, row.designation_name].filter(Boolean).join(' · ')}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {[row.department_name, row.section_name].filter(Boolean).join(' / ') || '-'}
                    </td>
                    {SUMMARY_FIELDS.map((field) => (
                      <td key={field.key} className="px-3 py-3">{row.summary[field.key] ?? 0}</td>
                    ))}
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void openPerson(row)}
                        className={smallButton}
                      >
                        Days
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {person && (
        <Modal title={person.user_name} onClose={() => setPerson(null)}>
          <DayTable days={person.daily_records} />
        </Modal>
      )}
    </div>
  )
}

function MyTab() {
  const [period, setPeriod] = useState<ReportPeriod>('month')
  const [date, setDate] = useState(today)
  const [report, setReport] = useState<AttendanceReport | null>(null)
  const [live, setLive] = useState<LiveRow | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    getMyLiveAttendance().then(setLive).catch(() => undefined)
    getMyAttendanceReport({ period, date })
      .then((data) => {
        setReport(data)
        setError('')
      })
      .catch((err) => setError(getApiError(err, 'Failed to load your attendance.')))
  }, [period, date])

  useEffect(load, [load])

  const download = async () => {
    try {
      await downloadAttendance('my', { period, date })
    } catch (err) {
      setError(getApiError(err, 'Failed to download the report.'))
    }
  }

  const mine = report?.results[0]
  return (
    <div className="space-y-4">
      {live && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#e5e7eb] bg-white px-4 py-3 text-xs text-[#374151]">
          <b>Today</b> <Status value={live.live_status} />
          <span>Shift: {live.shift_name || '-'}</span>
          <span>First entry: {clock(live.first_entry_at)}</span>
          <span className="inline-flex items-center gap-1.5">
            Final exit: <ExitCell row={live} />
          </span>
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-3">
          <PeriodSelect value={period} onChange={setPeriod} />
          <DateInput value={date} onChange={setDate} />
        </div>
        <Toolbar onRefresh={load} onDownload={download} />
      </div>
      <Notice error={error} />
      {mine && (
        <>
          <SummaryCards summary={mine.summary} />
          <DayTable days={mine.daily_records} />
        </>
      )}
    </div>
  )
}

export default function AttendancePage() {
  const role = getStoredRole()
  const seesOrganization = role === 'admin' || role === 'hr'
  const [tab, setTab] = useState<TabKey>(seesOrganization ? 'live' : 'my')

  return (
    <div className="w-full space-y-5 p-6">
      <PageHeader title="Attendance" subtitle="Live attendance and reports">
        {seesOrganization && (
          <Tabs
            active={tab}
            onChange={setTab}
            tabs={[
              { key: 'live', label: 'Live Attendance' },
              { key: 'report', label: 'Reports' },
              { key: 'my', label: 'My Attendance' },
            ]}
          />
        )}
      </PageHeader>
      {tab === 'live' ? <LiveTab /> : tab === 'report' ? <ReportTab /> : <MyTab />}
    </div>
  )
}
