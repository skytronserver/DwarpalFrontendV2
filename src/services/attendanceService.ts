import { api, type UserRole } from './api'

export type ReportPeriod = 'day' | 'week' | 'month' | 'quarter' | 'year' | 'financial_year'

export const REPORT_PERIODS: { value: ReportPeriod; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'quarter', label: 'Quarter' },
  { value: 'year', label: 'Year' },
  { value: 'financial_year', label: 'Financial year (Apr–Mar)' },
]

export interface AttendanceFilters {
  name: string
  department_id: string
  section_id: string
  designation_id: string
  shift_id: string
}

export const NO_FILTERS: AttendanceFilters = {
  name: '',
  department_id: '',
  section_id: '',
  designation_id: '',
  shift_id: '',
}

export interface DayRecord {
  attendance_date: string
  status: string
  live_status: string | null
  department_name: string
  shift_name: string
  scheduled_start_at: string | null
  scheduled_end_at: string | null
  first_entry_at: string | null
  final_exit_at: string | null
  is_forced_exit?: boolean
}

export interface AttendanceSummary {
  present_days: number
  half_days: number
  absent_days: number
  incomplete_days: number
  forced_exit_days: number
  leave_days: number
  holiday_days: number
  weekly_off_days: number
  late_days: number
  overtime_days: number
}

export interface ReportRow {
  user_id: number
  user_name: string
  employee_code: string | null
  role: string
  department_name: string
  section_name: string
  designation_name: string
  summary: AttendanceSummary
  daily_records: DayRecord[]
}

export interface AttendanceReport {
  period: { type: string; start_date: string; end_date: string; through_date: string }
  summary: AttendanceSummary
  results: ReportRow[]
}

export interface LiveRow {
  user_id: number
  user_name: string
  employee_code: string | null
  role: string
  department_name: string
  section_name: string
  designation_name: string
  shift_name: string
  attendance_date: string
  attendance_status: string | null
  live_status: string | null
  first_entry_at: string | null
  final_exit_at: string | null
  is_forced_exit: boolean
}

export type ReportQuery = {
  period: ReportPeriod
  date: string
  include_days?: boolean
  employee_id?: number
} & Partial<AttendanceFilters>

function basePath(role: UserRole): string {
  return role === 'admin' ? '/admin/attendance' : '/hr/attendance'
}

export async function getLiveAttendance(
  role: UserRole,
  filters: AttendanceFilters
): Promise<LiveRow[]> {
  const { data } = await api.get<{ results: LiveRow[] }>(`${basePath(role)}/live/`, {
    params: filters,
  })
  return data.results
}

/** The live address only knows today, so another date is read from the day report. */
export async function getDayAttendance(
  role: UserRole,
  filters: AttendanceFilters,
  date: string
): Promise<LiveRow[]> {
  const report = await getAttendanceReport(role, { ...filters, period: 'day', date })
  return report.results.map((row) => {
    const day = row.daily_records[0] as DayRecord | undefined
    return {
      user_id: row.user_id,
      user_name: row.user_name,
      employee_code: row.employee_code,
      role: row.role,
      department_name: day?.department_name || row.department_name,
      section_name: row.section_name,
      designation_name: row.designation_name,
      shift_name: day?.shift_name ?? '',
      attendance_date: day?.attendance_date ?? date,
      attendance_status: day?.status ?? null,
      live_status: null,
      first_entry_at: day?.first_entry_at ?? null,
      final_exit_at: day?.final_exit_at ?? null,
      is_forced_exit: day?.is_forced_exit ?? false,
    }
  })
}

export async function getAttendanceReport(
  role: UserRole,
  query: ReportQuery
): Promise<AttendanceReport> {
  const { data } = await api.get<AttendanceReport>(`${basePath(role)}/report/`, { params: query })
  return data
}

export async function getMyAttendanceReport(query: ReportQuery): Promise<AttendanceReport> {
  const { data } = await api.get<AttendanceReport>('/attendance/my/report/', { params: query })
  return data
}

export async function getMyLiveAttendance(): Promise<LiveRow> {
  const { data } = await api.get<{ attendance: LiveRow }>('/attendance/live/my/')
  return data.attendance
}

/** Saves the Excel file. Pass 'my' for the signed-in user's own report. */
export async function downloadAttendance(
  scope: UserRole | 'my',
  query: ReportQuery
): Promise<void> {
  const url = scope === 'my' ? '/attendance/my/report/' : `${basePath(scope)}/report/`
  const { data } = await api.get<Blob>(url, {
    params: { ...query, include_days: undefined, download: 'xlsx' },
    responseType: 'blob',
  })
  const link = document.createElement('a')
  const objectUrl = URL.createObjectURL(data)
  link.href = objectUrl
  link.download = `attendance_${query.period}_${query.date}.xlsx`
  link.click()
  setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000)
}
