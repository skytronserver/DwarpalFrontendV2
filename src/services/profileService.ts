import { api } from './api'

export interface MyProfile {
  id: number
  first_name: string
  last_name: string
  email: string | null
  phone_number: string
  role: string
  organization_name: string | null
  department: string | null
  section: string | null
  designation: string | null
  employee_code: string | null
  joining_date: string | null
  profile_image: string | null
  id_type: string | null
  id_verification_number: string | null
  /** Employees only: their latest own request for a new photo. */
  photo_request?: { status: string; created_at: string; rejection_reason: string } | null
}

/** Sent after the photo changes, so the header shows the new one at once. */
export const PROFILE_CHANGED_EVENT = 'dwarpal-profile-changed'

export async function getMyProfile(): Promise<MyProfile> {
  const { data } = await api.get<MyProfile>('/profile/')
  return data
}

export async function updateMyPhoto(photo: File): Promise<MyProfile> {
  const form = new FormData()
  form.append('profile_image', photo)
  const { data } = await api.patch<MyProfile>('/profile/update/', form)
  window.dispatchEvent(new Event(PROFILE_CHANGED_EVENT))
  return data
}
