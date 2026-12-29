import { api } from './api'

export type AuthorizationDuration = 'permanent' | 'temporary'
export type AuthorizationStatus = 'pending' | 'approved' | 'rejected'
export type ChangeType = 'update' | 'cancel'

export interface DepartmentAuthorizationCreateItem {
    employee_id: number
    department_id: number
    duration: AuthorizationDuration
    start_at?: string
    end_at?: string
}

export interface DepartmentAuthorization {
    authorization_id?: number
    id?: number
    organization_id?: number
    employee_id: number
    employee_name: string
    department_id: number
    department_name: string
    duration: AuthorizationDuration
    start_at: string | null
    end_at: string | null
    status: AuthorizationStatus
    rejection_reason?: string
    requested_by_id?: number
    requested_by?: string
    reviewed_by_id?: number
    reviewed_at?: string | null
    created_at?: string
    request_batch_id?: string
}

export interface DepartmentAuthorizationChangeRequest {
    change_request_id?: number
    id?: number
    authorization_id: number
    employee_id?: number
    employee_name?: string
    department_id?: number
    department_name?: string
    change_type: ChangeType
    current_duration?: AuthorizationDuration
    current_start_at?: string | null
    current_end_at?: string | null
    proposed_duration?: AuthorizationDuration
    proposed_start_at?: string | null
    proposed_end_at?: string | null
    reason: string
    status: AuthorizationStatus
    requested_by_id?: number
    requested_by?: string
    reviewed_by_id?: number
    reviewed_at?: string | null
    rejection_reason?: string
    created_at?: string
}

export interface ActiveDepartmentAuthorization {
    authorization_id: number
    department_id: number
    department_name: string
    duration: AuthorizationDuration
    start_at: string | null
    end_at: string | null
    status: AuthorizationStatus
    window: 'active'
}

export interface EmployeeWithDepartmentAuthorizations {
    employee_id: number
    employee_name: string
    employee_code: string
    primary_department_id: number
    primary_department_name: string
    authorizations: ActiveDepartmentAuthorization[]
}

export interface ActiveDepartmentAuthorizationResponse {
    success: boolean
    organization_id: number
    as_of: string
    count: number
    authorization_count: number
    results: EmployeeWithDepartmentAuthorizations[]
}

export interface CreateAuthorizationPayload {
    authorizations: DepartmentAuthorizationCreateItem[]
}

export type AuthorizationApprovalPayload =
    | { action: 'approve' }
    | { action: 'reject'; rejection_reason: string }

export type CreateChangeRequestPayload =
    | {
        authorization_id: number
        change_type: 'update'
        proposed_duration: 'permanent'
        reason: string
    }
    | {
        authorization_id: number
        change_type: 'update'
        proposed_duration: 'temporary'
        proposed_start_at: string
        proposed_end_at: string
        reason: string
    }
    | {
        authorization_id: number
        change_type: 'cancel'
        reason: string
    }

export async function createDepartmentAuthorizations(
    payload: CreateAuthorizationPayload
): Promise<{ authorizations: DepartmentAuthorizationCreateItem[] }> {
    const { data } = await api.post('/hr/department-authorizations/create/', payload)
    return data
}

export async function getActiveDepartmentAuthorizations(): Promise<
    ActiveDepartmentAuthorizationResponse
> {
    const { data } = await api.get<ActiveDepartmentAuthorizationResponse>(
        '/access-routes/department-authorizations/'
    )
    return data
}

export async function getPendingDepartmentAuthorizations(): Promise<DepartmentAuthorization[]> {
    const { data } = await api.get<
        DepartmentAuthorization[] | { results?: DepartmentAuthorization[] }
    >('/admin/pending-tasks/department_authorizations/')
    if (Array.isArray(data)) return data
    return data.results ?? []
}

export async function reviewDepartmentAuthorization(
    authorizationId: number,
    payload: AuthorizationApprovalPayload
): Promise<unknown> {
    const { data } = await api.post(
        `/admin/department-authorizations/${authorizationId}/approval/`,
        payload
    )
    return data
}

export async function submitDepartmentAuthorizationChange(
    payload: CreateChangeRequestPayload
): Promise<{ change_request: DepartmentAuthorizationChangeRequest }> {
    const { data } = await api.post(
        '/hr/department-authorizations/change-request/',
        payload
    )
    return data
}

export async function getPendingDepartmentAuthorizationChanges(): Promise<
    DepartmentAuthorizationChangeRequest[]
> {
    const { data } = await api.get<
        DepartmentAuthorizationChangeRequest[] | { results?: DepartmentAuthorizationChangeRequest[] }
    >('/admin/pending-tasks/department-authorization-changes/')
    if (Array.isArray(data)) return data
    return data.results ?? []
}

export async function reviewDepartmentAuthorizationChange(
    changeRequestId: number,
    payload: AuthorizationApprovalPayload
): Promise<unknown> {
    const { data } = await api.post(
        `/admin/department-authorization-changes/${changeRequestId}/approval/`,
        payload
    )
    return data
}
