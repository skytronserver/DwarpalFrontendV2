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

export const organizationFields = [
  { name: 'company_name', label: 'Company Name', type: 'text', placeholder: 'ABC Technologies Pvt Ltd' },
  { name: 'contact_email', label: 'Contact Email', type: 'email', placeholder: 'abc@example.com' },
  { name: 'contact_phone', label: 'Contact Phone', type: 'tel', placeholder: '9876543210' },
  { name: 'address', label: 'Address', type: 'text', placeholder: 'Guwahati, Assam, India' },
  { name: 'gst_number', label: 'GST Number', type: 'text', placeholder: '18ABCDE1234F1Z5' },
  { name: 'gst_file', label: 'GST Document', type: 'file', placeholder: '' },
  { name: 'latitude', label: 'Latitude', type: 'text', placeholder: '26.1445' },
  { name: 'longitude', label: 'Longitude', type: 'text', placeholder: '91.7362' },
]

export const adminFields = [
  { name: 'first_name', label: 'First Name', type: 'text', placeholder: 'Another' },
  { name: 'last_name', label: 'Last Name', type: 'text', placeholder: 'Admin' },
  { name: 'email', label: 'Email', type: 'email', placeholder: 'anotheradmin@example.com' },
  { name: 'phone_number', label: 'Phone Number', type: 'tel', placeholder: '9876543212' },
  { name: 'password', label: 'Password', type: 'password', placeholder: 'Enter password' },
  { name: 'confirm_password', label: 'Confirm Password', type: 'password', placeholder: 'Confirm password' },
]

export async function createOrgAdmin(
  payload: CreateAdminRequest
): Promise<unknown> {
  const { data } = await api.post('/admin/create/', payload)
  return data
}
