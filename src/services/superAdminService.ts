import { api } from './api'

export interface CreateSuperAdminPayload {
    first_name?: string
    last_name?: string
    email: string
    phone_number: string
    password: string
}

export interface SuperAdminUser {
    id: number
    role: string
    organization_id: number | null
    email: string
    phone_number: string
    first_name: string
    last_name: string
}

export interface CreateSuperAdminResponse {
    success: boolean
    message: string
    user: SuperAdminUser
}

export async function createSuperAdmin(
    payload: CreateSuperAdminPayload
): Promise<CreateSuperAdminResponse> {
    const { data } = await api.post<CreateSuperAdminResponse>(
        '/super-admin/create/',
        payload
    )
    return data
}
