import { api } from './api'

export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED'
export type LeaveType = 'PAID' | 'UNPAID'
export type LeaveCategory =
    | 'CL'
    | 'EL'
    | 'MEDICAL'
    | 'RESTRICTED_HOLIDAY'
    | 'OFFICIAL_TOUR'
    | 'OTHER'

export const LEAVE_CATEGORIES: { value: LeaveCategory; label: string }[] = [
    { value: 'CL', label: 'Casual Leave (CL)' },
    { value: 'EL', label: 'Earned Leave (EL)' },
    { value: 'MEDICAL', label: 'Medical Leave' },
    { value: 'RESTRICTED_HOLIDAY', label: 'Restricted Holiday' },
    { value: 'OFFICIAL_TOUR', label: 'Official Tour' },
    { value: 'OTHER', label: 'Other' },
]

export interface LeaveRequest {
    id: number
    organization: number
    employee: number
    employee_name: string
    employee_code: string
    from_date: string
    to_date: string
    total_days: number
    reason: string
    status: LeaveStatus
    leave_type: LeaveType | null
    leave_category: LeaveCategory
    leave_category_label: string
    supporting_document: string | null
    reviewed_by: number | null
    reviewed_by_name: string | null
    reviewed_at: string | null
    rejection_reason: string
    created_at: string
    updated_at: string
}

export interface LeaveCreatePayload {
    from_date: string
    to_date: string
    reason: string
    leave_category: LeaveCategory
    supporting_document: File | null
}

export type LeaveApprovalPayload =
    | { action: 'approve'; leave_type: LeaveType }
    | { action: 'reject'; rejection_reason: string }

export async function createLeaveRequest(
    payload: LeaveCreatePayload
): Promise<{ leave_request: LeaveRequest }> {
    const form = new FormData()
    form.append('leave_category', payload.leave_category)
    form.append('from_date', payload.from_date)
    form.append('to_date', payload.to_date)
    form.append('reason', payload.reason)
    if (payload.supporting_document) {
        form.append('supporting_document', payload.supporting_document)
    }
    const { data } = await api.post('/leave/requests/create/', form)
    return data
}

export async function getMyLeaveRequests(): Promise<LeaveRequest[]> {
    const { data } = await api.get<
        LeaveRequest[] | { results?: LeaveRequest[]; leave_requests?: LeaveRequest[] }
    >('/leave/requests/my/')
    if (Array.isArray(data)) return data
    return data.results ?? data.leave_requests ?? []
}

export async function getPendingLeaveRequests(): Promise<LeaveRequest[]> {
    const { data } = await api.get<
        LeaveRequest[] | { results?: LeaveRequest[]; pending_leave_requests?: LeaveRequest[] }
    >('/admin/pending-tasks/leave-requests/')
    if (Array.isArray(data)) return data
    return data.results ?? data.pending_leave_requests ?? []
}

export async function reviewLeaveRequest(
    leaveRequestId: number,
    payload: LeaveApprovalPayload
): Promise<{ leave_request: LeaveRequest }> {
    const { data } = await api.post(
        `/admin/leave-requests/${leaveRequestId}/approval/`,
        payload
    )
    return data
}

export async function getLeaveHistory(): Promise<LeaveRequest[]> {
    const { data } = await api.get<
        LeaveRequest[] | { results?: LeaveRequest[]; leave_requests?: LeaveRequest[] }
    >('/admin/leave-requests/history/')
    if (Array.isArray(data)) return data
    return data.results ?? data.leave_requests ?? []
}
