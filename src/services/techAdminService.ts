import { api } from './api'

export type AccessPointType =
  | 'main_entry'
  | 'main_exit'
  | 'stairs_gate'
  | 'floor_gate'
  | 'department_gate'

export interface AccessPointItem {
  id: number
  name: string
  point_type: AccessPointType | string
  description?: string
  organization?: number
  is_active?: boolean
  created_by?: number
  created_at?: string
  sequence?: number
}

export interface CreateAccessPointPayload {
  name: string
  point_type: AccessPointType | string
  description?: string
}

export interface DepartmentRouteItem {
  id?: number
  route_id?: number
  organization?: number
  department?: number
  department_id?: number
  department_name?: string
  version?: number
  approval_status?: string
  is_active?: boolean
  rejection_reason?: string
  submitted_by_id?: number
  access_points: AccessPointItem[]
  created_by?: number
}

export interface CreateDepartmentRoutePayload {
  department_id: number
  access_point_ids: number[]
}

export interface RouteApprovalPayload {
  action: 'approve' | 'reject'
  rejection_reason?: string
}

export interface ManualAccessPointAssignPayload {
  employee_id: number
  access_point_id: number
  remarks?: string
}

export interface AvailableDepartmentItem {
  id: number
  key?: string
  name: string
  description?: string
}

export interface AccessRoutesOverviewResponse {
  organization_id?: number
  total_users?: number
  users_with_routes: {
    user_id: number
    name?: string
    additional_route_count?: number
  }[]
  users_without_routes: {
    user_id: number
    name?: string
    reason?: string
  }[]
}

export interface PersonAccessRouteDetails {
  user?: {
    id?: number
    name?: string
    first_name?: string
    last_name?: string
    role?: string
    department_id?: number
    designation_id?: number
    employee_approval_status?: string
  }
  id?: number
  name?: string
  employee_name?: string
  first_name?: string
  last_name?: string
  primary_route?: unknown
  additional_department_authorizations?: unknown[]
  ordered_access_points?: AccessPointItem[]
  access_points?: AccessPointItem[]
  authorization_history?: unknown[]
  [key: string]: unknown
}

// 18A: Tech Admin creates a physical access point
export async function createAccessPoint(
  payload: CreateAccessPointPayload
): Promise<AccessPointItem> {
  const { data } = await api.post<AccessPointItem>(
    '/tech-admin/access-points/create/',
    payload
  )
  return data
}

// 18B: Tech Admin creates a draft department route
export async function createDepartmentRoute(
  payload: CreateDepartmentRoutePayload
): Promise<DepartmentRouteItem> {
  const { data } = await api.post<DepartmentRouteItem>(
    '/tech-admin/department-routes/create/',
    payload
  )
  return data
}

// 18C: Tech Admin updates access points order on a draft route
export async function updateDepartmentRouteDraft(
  routeId: number,
  accessPointIds: number[]
): Promise<DepartmentRouteItem> {
  const { data } = await api.put<DepartmentRouteItem>(
    `/tech-admin/department-routes/${routeId}/update/`,
    { access_point_ids: accessPointIds }
  )
  return data
}

// 18D: Tech Admin submits a draft route for Admin approval
export async function submitDepartmentRoute(
  routeId: number
): Promise<DepartmentRouteItem> {
  const { data } = await api.post<DepartmentRouteItem>(
    `/tech-admin/department-routes/${routeId}/submit/`
  )
  return data
}

// 18E: Admin fetches pending department routes
export async function getPendingDepartmentRoutes(): Promise<
  DepartmentRouteItem[]
> {
  try {
    const { data } = await api.get<{
      results?: DepartmentRouteItem[]
      department_routes?: DepartmentRouteItem[]
    }>('/admin/pending-tasks/department_routes/')

    const dedicated = data.results ?? data.department_routes ?? []
    if (dedicated.length > 0) return dedicated
  } catch {
    // Fall back to /admin/pending-tasks/ below
  }

  const { data } = await api.get<{
    pending_tasks?: { department_routes?: DepartmentRouteItem[] }
    department_routes?: DepartmentRouteItem[]
  }>('/admin/pending-tasks/')

  return (
    data.pending_tasks?.department_routes ??
    data.department_routes ??
    []
  )
}

// 18F: Admin approves or rejects a pending department route
export async function reviewDepartmentRoute(
  routeId: number | string,
  payload: RouteApprovalPayload
): Promise<unknown> {
  const { data } = await api.post(
    `/admin/department-routes/${routeId}/approval/`,
    payload
  )
  return data
}

// 18G: Tech Admin manually assigns an individual access point to an employee
export async function assignAccessPointToEmployee(
  payload: ManualAccessPointAssignPayload
): Promise<unknown> {
  const { data } = await api.post(
    '/tech-admin/access-points/assignments/assign/',
    payload
  )
  return data
}

// 18H: Tech Admin manually unassigns an individual access point from an employee
export async function unassignAccessPointFromEmployee(
  payload: ManualAccessPointAssignPayload
): Promise<unknown> {
  const { data } = await api.post(
    '/tech-admin/access-points/assignments/unassign/',
    payload
  )
  return data
}

// 18I: Tech Admin fetches available departments (falls back to /departments/)
export async function getAvailableDepartments(): Promise<
  AvailableDepartmentItem[]
> {
  try {
    const { data } = await api.get<
      | AvailableDepartmentItem[]
      | { departments?: AvailableDepartmentItem[]; results?: AvailableDepartmentItem[] }
    >('/tech-admin/available-departments/')

    if (Array.isArray(data)) return data
    const list = data.departments ?? data.results
    if (Array.isArray(list)) return list
  } catch {
    // Fallback to approved organization departments endpoint
  }

  const { data } = await api.get<{ departments?: AvailableDepartmentItem[] }>(
    '/departments/'
  )
  return data.departments ?? []
}

// 18J: Organization-wide access routes overview
export async function getAccessRoutesOverview(): Promise<AccessRoutesOverviewResponse> {
  const { data } = await api.get<AccessRoutesOverviewResponse>(
    '/access-routes/overview/'
  )
  return data
}

// 18K: Employee access route details and history
export async function getPersonAccessRouteDetails(
  userId: number | string
): Promise<PersonAccessRouteDetails> {
  const { data } = await api.get<PersonAccessRouteDetails>(
    `/access-routes/people/${userId}/`
  )
  return data
}
