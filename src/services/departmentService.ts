import { api } from './api'

export interface DepartmentItem {
    id?: number
    key: string
    name: string
    description: string
    is_active?: boolean
}

export interface SectionItem {
    id?: number
    key: string
    name: string
    description: string
    department_key?: string
    department?: {
        id: number
        name: string
        key?: string
    }
    is_active?: boolean
}

export interface DesignationItem {
    id?: number
    key: string
    name: string
    description: string
    is_active?: boolean
}

export interface DepartmentSetupPayload {
    departments: DepartmentItem[]
    sections: SectionItem[]
    designations: DesignationItem[]
}

export interface DepartmentSetupResponse {
    id?: number
    submission_id?: number
    status?: string
}

export interface ApprovedStructureResponse {
    departments?: DepartmentItem[]
    sections?: SectionItem[]
    designations?: DesignationItem[]
}

export interface ApprovalPayload {
    action: 'approve' | 'reject'
    rejection_reason?: string
}

export interface PendingTaskItem {
    id?: number
    submission_id?: number
    object_id?: number
    task_type?: string
    type?: string
    title?: string
    status?: string
    submitted_by?: string | { name?: string; first_name?: string; last_name?: string; phone_number?: string }
    created_at?: string
    departments?: DepartmentItem[]
    sections?: SectionItem[]
    designations?: DesignationItem[]
    payload?: DepartmentSetupPayload
    data?: DepartmentSetupPayload
}

function extractTaskList(raw: unknown): PendingTaskItem[] {
    if (Array.isArray(raw)) return raw as PendingTaskItem[]
    if (!raw || typeof raw !== 'object') return []

    const obj = raw as Record<string, unknown>
    const candidateKeys = [
        'results',
        'tasks',
        'pending_tasks',
        'submissions',
        'department_setups',
        'data',
    ]
    for (const key of candidateKeys) {
        if (Array.isArray(obj[key])) {
            return obj[key] as PendingTaskItem[]
        }
    }

    if ('submission_id' in obj || 'id' in obj) {
        return [obj as PendingTaskItem]
    }
    return []
}

// Fetch pending tasks for Admin approval
export async function getAdminPendingTasks(): Promise<PendingTaskItem[]> {
    const { data } = await api.get<unknown>('/admin/pending-tasks/')
    return extractTaskList(data)
}

// 8A & 8B: HR submits new setup or updates existing records (include id to update)
export async function submitDepartmentSetup(
    payload: DepartmentSetupPayload
): Promise<DepartmentSetupResponse> {
    const { data } = await api.post<DepartmentSetupResponse>(
        '/departments/setup/submit/',
        payload
    )
    return data
}

// 8C: Admin approves or rejects a pending submission by submission_id
export async function reviewDepartmentSetup(
    submissionId: number | string,
    payload: ApprovalPayload
): Promise<unknown> {
    const { data } = await api.post(
        `/departments/setup/${submissionId}/approval/`,
        payload
    )
    return data
}

// 8D: HR or Admin retrieves active approved departments, sections, and designations
export async function getDepartmentsStructure(): Promise<ApprovedStructureResponse> {
    const { data } = await api.get<ApprovedStructureResponse>('/departments/')
    return data
}