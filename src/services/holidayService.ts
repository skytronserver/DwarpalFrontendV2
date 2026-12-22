import { api } from './api'

export interface HolidayShiftRef {
    id: number
    name: string
    shift_type?: string
    start_time?: string
    end_time?: string
}

export interface HolidayItem {
    id: number
    organization_id?: number
    name: string
    start_date: string
    end_date: string
    description?: string
    shifts?: HolidayShiftRef[]
    created_by_id?: number
    created_at?: string
    updated_at?: string
}

export interface CreateHolidayPayload {
    name: string
    start_date: string
    end_date: string
    description?: string
    shift_ids: number[]
}

export interface UpdateHolidayPayload {
    action: 'UPDATE'
    holiday_id: number
    name?: string
    start_date?: string
    end_date?: string
    description?: string
    shift_ids?: number[]
}

export interface HolidayApprovalPayload {
    action: 'approve' | 'reject'
    rejection_reason?: string
}

export interface PendingHolidaySubmission {
    id?: number
    submission_id?: number
    holiday_id?: number | null
    action?: 'CREATE' | 'UPDATE' | string
    status?: string
    submitted_by?:
    | string
    | { name?: string; first_name?: string; last_name?: string; phone_number?: string }
    submitted_at?: string
    created_at?: string
    proposed_data?: {
        name?: string
        start_date?: string
        end_date?: string
        description?: string
        shift_ids?: number[]
    }
}

// 14A: HR submits a new holiday for Admin approval
export async function submitNewHoliday(
    payload: CreateHolidayPayload
): Promise<unknown> {
    const { data } = await api.post('/holidays/submit/', payload)
    return data
}

// 14E: HR submits updates to an existing holiday for Admin approval
export async function submitHolidayUpdate(
    payload: UpdateHolidayPayload
): Promise<unknown> {
    const { data } = await api.post('/holidays/submit/', payload)
    return data
}

// 14B: Admin approves or rejects a holiday submission
export async function reviewHolidaySubmission(
    submissionId: number | string,
    payload: HolidayApprovalPayload
): Promise<unknown> {
    const { data } = await api.post(
        `/holidays/submissions/${submissionId}/approval/`,
        payload
    )
    return data
}

// 14C: Admin or HR lists approved holidays
export async function getHolidays(): Promise<HolidayItem[]> {
    const { data } = await api.get<
        HolidayItem[] | { holidays?: HolidayItem[]; results?: HolidayItem[] }
    >('/holidays/list/')

    if (Array.isArray(data)) return data
    return data.holidays ?? data.results ?? []
}

// 14D: Admin or HR gets a single holiday's details
export async function getHolidayById(holidayId: number): Promise<HolidayItem> {
    const { data } = await api.get<HolidayItem | { holiday?: HolidayItem }>(
        `/holidays/${holidayId}/`
    )
    if (data && typeof data === 'object' && 'holiday' in data && data.holiday) {
        return data.holiday
    }
    return data as HolidayItem
}

// 14F: Admin permanently deletes a holiday
export async function deleteHoliday(holidayId: number): Promise<unknown> {
    const { data } = await api.delete(`/holidays/${holidayId}/delete/`)
    return data
}

// 14G: Admin fetches pending holiday submissions
export async function getPendingHolidaySubmissions(): Promise<
    PendingHolidaySubmission[]
> {
    const { data } = await api.get<
        | PendingHolidaySubmission[]
        | {
            results?: PendingHolidaySubmission[]
            holiday_submissions?: PendingHolidaySubmission[]
            pending_tasks?: { holiday_submissions?: PendingHolidaySubmission[] }
        }
    >('/admin/pending-tasks/holiday_submissions/')

    if (Array.isArray(data)) return data
    return (
        data.results ??
        data.holiday_submissions ??
        data.pending_tasks?.holiday_submissions ??
        []
    )
}