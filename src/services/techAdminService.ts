import { api } from './api'

// 18L: Individual access management
export async function getIndividualAccessPeople(): Promise<unknown> {
  const { data } = await api.get('/tech-admin/individual-access/people/')
  return data
}

export async function getIndividualAccessOptions(): Promise<unknown> {
  const { data } = await api.get('/tech-admin/individual-access/options/')
  return data
}

export async function getIndividualAccessAssignments(params?: {
  user_id?: number | string
  guest_invitation_id?: number | string
}): Promise<unknown> {
  const { data } = await api.get('/tech-admin/individual-access/assignments/', {
    params,
  })
  return data
}

export type IndividualAccessAssignmentPayload =
  | { user_id: number; access_point_id: number }
  | { user_id: number; access_point_ids: number[] }
  | { user_id: number; route_id: number }
  | { guest_invitation_id: number; access_point_id: number }
  | { guest_invitation_id: number; access_point_ids: number[] }
  | { guest_invitation_id: number; route_id: number }

export async function assignIndividualAccess(
  payload: IndividualAccessAssignmentPayload,
): Promise<unknown> {
  const { data } = await api.post(
    '/tech-admin/individual-access/assignments/',
    payload,
  )
  return data
}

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
  point_type?: AccessPointType | string
  description?: string
}

export interface DepartmentRouteItem {
  id?: number
  route_id?: number
  organization?: number
  department?: number | { id: number; name: string }
  department_id?: number
  department_name?: string
  department_gate_id?: number | null
  version?: number
  approval_status?: string
  is_active?: boolean
  rejection_reason?: string
  submitted_by_id?: number
  submitted_by?: string
  submitted_at?: string
  access_points: AccessPointItem[]
  created_by?: number
}

export interface CreateDepartmentRoutePayload {
  department_id: number
  access_point_ids: number[]
  department_gate_id?: number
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

export interface AccessPointDropdownItem {
  id: number
  name: string
}

export interface AvailableDepartmentItem {
  id: number
  key?: string
  name: string
  description?: string
  sections?: { id: number; name: string; description?: string }[]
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

// 18A.1: Tech Admin fetches active access points dropdown (sorted alphabetically)
export async function getAccessPointsDropdown(): Promise<
  AccessPointDropdownItem[]
> {
  const { data } = await api.get<
    | AccessPointDropdownItem[]
    | { access_points?: AccessPointDropdownItem[]; results?: AccessPointDropdownItem[] }
  >('/tech-admin/access-points/dropdown/')

  if (Array.isArray(data)) return data
  return data.access_points ?? data.results ?? []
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

// 18C: Tech Admin updates access points order and department gate on a draft route
export async function updateDepartmentRouteDraft(
  routeId: number,
  payload: { access_point_ids: number[]; department_gate_id?: number }
): Promise<DepartmentRouteItem> {
  const { data } = await api.put<DepartmentRouteItem>(
    `/tech-admin/department-routes/${routeId}/update/`,
    payload
  )
  return data
}

// 18D: Tech Admin submits a draft route for Admin approval
export async function submitDepartmentRoute(
  routeId: number
): Promise<DepartmentRouteItem> {
  const { data } = await api.post<DepartmentRouteItem>(
    `/tech-admin/department-routes/${routeId}/submit/`,
    {}
  )
  return data
}

// 18E: Admin fetches pending department routes
export async function getPendingDepartmentRoutes(): Promise<
  DepartmentRouteItem[]
> {
  const { data } = await api.get<{
    results?: DepartmentRouteItem[]
    department_routes?: DepartmentRouteItem[]
  }>('/admin/pending-tasks/department_routes/')

  return data.results ?? data.department_routes ?? []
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

// 18A.2 / 18I: Tech Admin fetches available departments
export async function getAvailableDepartments(): Promise<
  AvailableDepartmentItem[]
> {
  const { data } = await api.get<
    | AvailableDepartmentItem[]
    | {
      available_departments?: AvailableDepartmentItem[]
      departments?: AvailableDepartmentItem[]
      results?: AvailableDepartmentItem[]
      data?: AvailableDepartmentItem[]
    }
  >('/tech-admin/available-departments/')

  if (Array.isArray(data)) return data
  return (
    data.available_departments ??
    data.departments ??
    data.results ??
    data.data ??
    []
  )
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
