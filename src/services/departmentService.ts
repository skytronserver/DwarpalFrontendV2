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

/** One department, section or designation inside a request. Each is decided on its own. */
export interface SetupItem {
    ref: string
    kind: 'department' | 'section' | 'designation'
    change: 'new' | 'edit' | 'remove'
    name: string
    description: string
    department_name: string | null
    current: { name?: string; description?: string } | null
    status: 'pending' | 'approved' | 'rejected' | 'unchanged'
    rejection_reason: string
}

export interface PendingSetup {
    submission_id: number
    submitter: string
    submitted_at: string | null
    items: SetupItem[]
}

export async function getPendingSetups(): Promise<PendingSetup[]> {
    const { data } = await api.get<{ results: Record<string, unknown>[] }>(
        '/admin/pending-tasks/department_setups/'
    )
    return data.results.map((row) => {
        const by = row.submitted_by
        const person = by && typeof by === 'object' ? (by as Record<string, string>) : null
        return {
            submission_id: Number(row.submission_id ?? row.id),
            submitter: person
                ? person.name || `${person.first_name ?? ''} ${person.last_name ?? ''}`.trim()
                : String(by ?? ''),
            submitted_at: (row.submitted_at as string | null) ?? null,
            items: (row.items as SetupItem[]) ?? [],
        }
    })
}

/** Leave `items` out to decide everything that is still undecided. */
export async function reviewSetupItems(
    submissionId: number,
    payload: { items?: string[]; action: 'approve' | 'reject'; rejection_reason?: string }
): Promise<void> {
    await api.post(`/departments/setup/${submissionId}/items/review/`, payload)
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

// 8D: HR or Admin retrieves active approved departments, sections, and designations
export async function getDepartmentsStructure(): Promise<ApprovedStructureResponse> {
    const { data } = await api.get<ApprovedStructureResponse>('/departments/')
    // Saved rows have no key, but a request links its sections to departments by key.
    return {
        departments: (data.departments ?? []).map((item) => ({
            ...item,
            key: item.key || `dept-${item.id}`,
        })),
        sections: (data.sections ?? []).map((item) => ({
            ...item,
            key: item.key || `sec-${item.id}`,
            department_key:
                item.department_key || (item.department ? `dept-${item.department.id}` : undefined),
        })),
        designations: (data.designations ?? []).map((item) => ({
            ...item,
            key: item.key || `desig-${item.id}`,
        })),
    }
}