import { api } from './api'

export interface AssignedShift {
    shift_id: number
    shift_name: string
    shift_type: string
    working_days: string[]
    start_time: string
    end_time: string
    start_date: string | null
    end_date: string | null
    is_active: boolean
}

export interface EmployeeApprovalPayload {
    action: 'approve' | 'reject'
    rejection_reason?: string
}

export interface EmployeeRecord {
    id: number
    employee_name?: string
    first_name?: string
    last_name?: string
    full_name?: string
    name?: string
    email?: string
    phone_number?: string
    user?: {
        first_name?: string
        last_name?: string
        email?: string
        phone_number?: string
    }
    date_of_birth?: string
    gender?: string
    residential_address?: string
    employee_code?: string
    code?: string
    joining_date?: string
    employment_type?: string
    duration?: string
    department: number | string | { id: number; name: string }
    section?: number | string | { id: number; name: string } | null
    designation: number | string | { id: number; name: string }
    id_type?: string
    id_verification_number?: string
    profile_image?: string | null
    id_verification_file?: string | null
    approval_status?: string
    employee_approval_status?: string
    is_active?: boolean
    created_at?: string
    assigned_shifts?: AssignedShift[]
}

// 9A: HR creates a new employee (supports files via multipart/form-data)
export async function createEmployee(
    payload: FormData
): Promise<EmployeeRecord> {
    const { data } = await api.post<EmployeeRecord>(
        '/employees/create/',
        payload,
        {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        }
    )
    return data
}

// 9B: HR or Admin lists all non-deleted employees
export async function getEmployees(): Promise<EmployeeRecord[]> {
    const { data } = await api.get<
        EmployeeRecord[] | { results?: EmployeeRecord[]; employees?: EmployeeRecord[] }
    >('/employees/list/')
    if (Array.isArray(data)) return data
    return data.results ?? data.employees ?? []
}

// 9B: HR or Admin fetches single employee details (includes assigned_shifts)
export async function getEmployeeById(
    employeeId: number
): Promise<EmployeeRecord> {
    const { data } = await api.get<EmployeeRecord>(`/employees/${employeeId}/`)
    return data
}

export interface EmployeeUpdateRequest {
    id: number
    employee_id: number
    employee_name: string
    employee_code: string
    changes: { key: string; field: string; before: string | null; after: string | null }[]
    profile_image: string | null
    id_verification_file: string | null
    status: string
    requested_by: string | null
    created_at: string
}

// 9C: Admin edits apply at once. HR edits of approved employees wait for Admin approval.
export async function updateEmployee(
    employeeId: number,
    payload: FormData | Record<string, unknown>
): Promise<{ pendingApproval: boolean }> {
    const { data, status } = await api.patch<{ pending_approval?: boolean }>(
        `/employees/${employeeId}/update/`,
        payload
    )
    return { pendingApproval: status === 202 || data?.pending_approval === true }
}

export async function getEmployeeUpdateRequests(): Promise<EmployeeUpdateRequest[]> {
    const { data } = await api.get<{ results: EmployeeUpdateRequest[] }>(
        '/employees/update-requests/'
    )
    return data.results
}

export async function reviewEmployeeUpdate(
    requestId: number,
    payload: EmployeeApprovalPayload
): Promise<void> {
    await api.post(`/employees/update-requests/${requestId}/approval/`, payload)
}

// 10A: Admin lists employees awaiting approval
export async function getPendingEmployees(): Promise<EmployeeRecord[]> {
    const { data } = await api.get<
        | EmployeeRecord[]
        | {
            results?: EmployeeRecord[]
            employees?: EmployeeRecord[]
            pending_employees?: EmployeeRecord[]
        }
    >('/employees/pending/')

    if (Array.isArray(data)) return data
    return data.pending_employees ?? data.results ?? data.employees ?? []
}

// 10B: Admin approves or rejects a pending employee
export async function reviewEmployee(
    employeeId: number,
    payload: EmployeeApprovalPayload
): Promise<unknown> {
    const { data } = await api.post(`/employees/${employeeId}/approval/`, payload)
    return data
}

// 10C: Admin soft-deletes an employee
export async function softDeleteEmployee(employeeId: number): Promise<unknown> {
    const { data } = await api.delete(`/employees/${employeeId}/delete/`)
    return data
}

