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