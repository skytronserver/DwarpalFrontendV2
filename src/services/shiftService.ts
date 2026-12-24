import { api } from './api'

export type ShiftType = 'permanent' | 'temporary'

export interface ShiftItem {
    id: number
    name: string
    shift_type: ShiftType
    working_days: string[]
    start_time: string
    end_time: string
    description?: string
    start_date?: string | null
    end_date?: string | null
    is_active?: boolean
    created_at?: string
}

export type ShiftSubmitPayload =
    | {
        action: 'create'
        name: string
        shift_type: ShiftType
        working_days: string[]
        start_time: string
        end_time: string
        description?: string
        start_date?: string
        end_date?: string
    }
    | {
        action: 'update'
        shift_id: number
        name?: string
        shift_type?: ShiftType
        working_days?: string[]
        start_time?: string
        end_time?: string
        description?: string
        start_date?: string | null
        end_date?: string | null
    }
    | {
        action: 'delete'
        shift_id: number
    }

export interface ShiftApprovalPayload {
    action: 'approve' | 'reject'
    rejection_reason?: string
}

export interface PendingShiftSubmission {
    id?: number
    submission_id?: number
    action?: 'create' | 'update' | 'delete'
    shift_id?: number
    status?: string
    submitted_by?:
    | string
    | { name?: string; first_name?: string; last_name?: string; phone_number?: string }
    submitted_at?: string
    created_at?: string
    name?: string
    shift_type?: ShiftType
    working_days?: string[]
    start_time?: string
    end_time?: string
    description?: string
    start_date?: string | null
    end_date?: string | null
    proposed_data?: Partial<ShiftItem>
    payload?: Partial<ShiftItem>
    data?: Partial<ShiftItem>
}

// 11A: HR submits shift create, update, or delete request (goes to Admin for approval)
export async function submitShiftRequest(
    payload: ShiftSubmitPayload
): Promise<unknown> {
    const { data } = await api.post('/shifts/submit/', payload)
    return data
}

// 11B: Admin approves or rejects a shift submission
export async function reviewShiftSubmission(
    submissionId: number | string,
    payload: ShiftApprovalPayload
): Promise<unknown> {
    const { data } = await api.post(
        `/shifts/submissions/${submissionId}/approval/`,
        payload
    )
    return data
}

// 11C: Admin or HR lists shifts (optionally including inactive shifts)
export async function getShifts(
    includeInactive = false
): Promise<ShiftItem[]> {
    const url = includeInactive
        ? '/shifts/list/?include_inactive=true'
        : '/shifts/list/'
    const { data } = await api.get<
        ShiftItem[] | { results?: ShiftItem[]; shifts?: ShiftItem[] }
    >(url)

    if (Array.isArray(data)) return data
    return data.shifts ?? data.results ?? []
}

// 11C: Admin or HR views a single shift's details
export async function getShiftById(shiftId: number): Promise<ShiftItem> {
    const { data } = await api.get<ShiftItem>(`/shifts/${shiftId}/`)
    return data
}

function extractPendingList<T>(raw: unknown, keys: string[]): T[] {
    if (Array.isArray(raw)) return raw as T[]
    if (!raw || typeof raw !== 'object') return []

    const root = raw as Record<string, unknown>
    if (Array.isArray(root.pending_tasks)) {
        return root.pending_tasks as T[]
    }

    const pending =
        root.pending_tasks && typeof root.pending_tasks === 'object'
            ? (root.pending_tasks as Record<string, unknown>)
            : root

    for (const source of [pending, root]) {
        for (const key of keys) {
            if (Array.isArray(source[key])) {
                return source[key] as T[]
            }
        }
    }

    return []
}

// Fetch pending shift submissions from Admin pending-tasks endpoint
export async function getPendingShiftSubmissions(): Promise<
    PendingShiftSubmission[]
> {
    const { data } = await api.get<unknown>('/admin/pending-tasks/shift_submissions/')
    return extractPendingList<PendingShiftSubmission>(data, [
        'shift_submissions',
        'shifts',
        'shift_setups',
        'shift_requests',
        'tasks',
        'results',
        'submissions',
        'data',
    ])
}

export interface ShiftAssignmentPayload {
    shift_id: number
    employee_ids?: number[]
    department_ids?: number[]
    section_ids?: number[]
    designation_ids?: number[]
}

export interface ShiftAssignedEmployee {
    id: number
    first_name?: string
    last_name?: string
    employee_name?: string
    email?: string
    phone_number?: string
    employee_code?: string
    department?: number | string | { id: number; name: string }
    section?: number | string | { id: number; name: string } | null
    designation?: number | string | { id: number; name: string }
    is_active?: boolean
}

export interface PendingShiftAssignmentSubmission {
    id?: number
    submission_id?: number
    status?: string
    submitted_by?:
        | string
        | { name?: string; first_name?: string; last_name?: string; phone_number?: string }
    submitted_at?: string
    created_at?: string
    shift_id?: number
    shift_name?: string
    shift?: {
        id?: number
        name?: string
        shift_type?: ShiftType
        start_time?: string
        end_time?: string
    }
    employee_ids?: number[]
    employees?: ShiftAssignedEmployee[]
    department_ids?: number[]
    section_ids?: number[]
    designation_ids?: number[]
    proposed_data?: {
        shift_id?: number
        shift_name?: string
        employee_ids?: number[]
        department_ids?: number[]
        section_ids?: number[]
        designation_ids?: number[]
    }
}

// 12A: HR submits employee shift assignment request
export async function submitShiftAssignment(
    payload: ShiftAssignmentPayload
): Promise<unknown> {
    const { data } = await api.post('/shifts/assignments/submit/', payload)
    return data
}

// 12B: Admin approves or rejects a shift assignment submission
export async function reviewShiftAssignmentSubmission(
    submissionId: number | string,
    payload: ShiftApprovalPayload
): Promise<unknown> {
    const { data } = await api.post(
        `/shifts/assignments/submissions/${submissionId}/approval/`,
        payload
    )
    return data
}

// 12C: Admin or HR views employees currently assigned to a shift
export async function getShiftEmployees(
    shiftId: number
): Promise<ShiftAssignedEmployee[]> {
    const { data } = await api.get<
        ShiftAssignedEmployee[] | { employees?: ShiftAssignedEmployee[] }
    >(`/shifts/${shiftId}/employees/`)

    if (Array.isArray(data)) return data
    return data.employees ?? []
}

// Fetch pending shift assignment submissions from Admin pending-tasks endpoint
export async function getPendingShiftAssignmentSubmissions(): Promise<
    PendingShiftAssignmentSubmission[]
> {
    const { data } = await api.get<unknown>('/admin/pending-tasks/shift_assignments/')
    return extractPendingList<PendingShiftAssignmentSubmission>(data, [
        'shift_assignments',
        'shift_assignment_submissions',
        'assignment_submissions',
        'employee_shift_assignments',
        'tasks',
        'results',
        'submissions',
        'data',
    ])
}

export interface ShiftUpdatePayload {
    shift_id: number
    employee_ids: number[]
    reason: string
}

export interface PendingShiftUpdateRequest {
    id?: number
    update_id?: number
    shift?: {
        id?: number
        name?: string
        shift_type?: ShiftType
        start_time?: string
        end_time?: string
    }
    employee_ids?: number[]
    employees?: (ShiftAssignedEmployee & {
        assigned_shifts?: { shift_id: number; shift_name: string }[]
    })[]
    reason?: string
    submitted_by?:
        | string
        | { name?: string; first_name?: string; last_name?: string; phone_number?: string }
    submitted_at?: string
    created_at?: string
    status?: string
}

// 12F.1: HR submits a request to change employee(s)' active shift
export async function submitShiftUpdateRequest(
    payload: ShiftUpdatePayload
): Promise<unknown> {
    const { data } = await api.post('/shifts/assignments/updates/submit/', payload)
    return data
}

// 12F.2: Admin lists pending shift update requests
export async function getPendingShiftUpdateRequests(): Promise<
    PendingShiftUpdateRequest[]
> {
    const { data } = await api.get<unknown>(
        '/admin/pending-tasks/shift-assignment-updates/'
    )
    return extractPendingList<PendingShiftUpdateRequest>(data, [
        'results',
        'update_requests',
        'shift_assignment_updates',
        'tasks',
        'data',
    ])
}

// 12F.3 & 12F.4: Admin approves or rejects a shift update request
export async function reviewShiftUpdateRequest(
    updateId: number | string,
    payload: ShiftApprovalPayload
): Promise<unknown> {
    const { data } = await api.post(
        `/shifts/assignments/updates/${updateId}/approval/`,
        payload
    )
    return data
}
