import { api } from './api'

export type AttendanceReport = unknown
export type LiveAttendance = unknown

export async function fetchAdminAttendanceReport<T = AttendanceReport>(): Promise<T> {
  const { data } = await api.get<T>('/admin/attendance/report/')
  return data
}

export async function fetchAdminLiveAttendance<T = LiveAttendance>(): Promise<T> {
  const { data } = await api.get<T>('/admin/attendance/live/')
  return data
}

export async function fetchUserLiveAttendance<T = LiveAttendance>(
  userId: string | number
): Promise<T> {
  const { data } = await api.get<T>(
    `/admin/attendance/live/${encodeURIComponent(String(userId))}/`
  )
  return data
}

export async function fetchHrAttendanceReport<T = AttendanceReport>(): Promise<T> {
  const { data } = await api.get<T>('/hr/attendance/report/')
  return data
}

export async function fetchHrLiveAttendance<T = LiveAttendance>(): Promise<T> {
  const { data } = await api.get<T>('/hr/attendance/live/')
  return data
}

export async function fetchHrEmployeeLiveAttendance<T = LiveAttendance>(
  userId: string | number
): Promise<T> {
  const { data } = await api.get<T>(
    `/hr/attendance/live/${encodeURIComponent(String(userId))}/`
  )
  return data
}

export async function fetchMyAttendanceReport<T = AttendanceReport>(): Promise<T> {
  const { data } = await api.get<T>('/attendance/my/report/')
  return data
}

export async function fetchMyLiveAttendance<T = LiveAttendance>(): Promise<T> {
  const { data } = await api.get<T>('/attendance/live/my/')
  return data
}
