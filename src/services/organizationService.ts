import { api } from './api'

export interface Organization {
  id: number
  company_name: string
  contact_email: string
  contact_phone: string
  address: string
  gst_number: string
  gst_file?: string | null
  latitude: string
  longitude: string
}

export interface CreateAdminRequest {
  first_name: string
  last_name: string
  email: string
  phone_number: string
  organization: number
  password: string
  confirm_password: string
}

export async function getOrganizations(): Promise<Organization[]> {
  const { data } = await api.get<Organization[] | { results?: Organization[] }>(
    '/organizations/'
  )
  return Array.isArray(data) ? data : (data.results ?? [])
}

export async function getOrganizationById(pk: number): Promise<Organization> {
  const { data } = await api.get<Organization>(`/organizations/${pk}/`)
  return data
}

export async function createOrganization(
  payload: FormData
): Promise<Organization> {
  const { data } = await api.post<Organization>('/organizations/', payload, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
  return data
}

export async function createOrgAdmin(
  payload: CreateAdminRequest
): Promise<unknown> {
  const { data } = await api.post('/admin/create/', payload)
  return data
}
