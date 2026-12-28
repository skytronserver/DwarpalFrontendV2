import { api } from './api'

export interface GuestInput {
  full_name: string
  phone_number: string
  password: string
  visit_start_at: string
  visit_end_at: string
  reason: string
}

export interface GuestVisitChange {
  id: number
  invitation_id: number
  guest_name: string
  change_type: 'POSTPONEMENT' | 'PREPONEMENT' | 'EXTENSION'
  requested_start_at?: string
  requested_end_at: string
  reason: string
  status: string
  rejection_reason?: string
  reviewed_at?: string
  created_at?: string
}

export interface GuestInvitation {
  id: number
  request_batch_id?: string
  full_name: string
  phone_number: string
  id_proof_number?: string
  address?: string
  company?: string
  designation?: string
  visit_start_at: string
  visit_end_at: string
  reason: string
  status: string
  rejection_reason?: string
  visit_change_requests?: GuestVisitChange[]
  created_at?: string
}

export interface PendingGuestInvitation {
  invitation_id: number
  request_batch_id?: string
  guest: {
    full_name: string
    phone_number: string
    id_proof_number?: string
    address?: string
    company?: string
    designation?: string
  }
  visit_start_at: string
  visit_end_at: string
  reason: string
  invited_by?: string
  status: string
  created_at?: string
}

export interface PendingGuestChange {
  change_request_id: number
  invitation_id: number
  request_batch_id?: string
  guest: { full_name: string; phone_number: string }
  change_type: 'POSTPONEMENT' | 'PREPONEMENT' | 'EXTENSION'
  current_visit_start_at: string
  current_visit_end_at: string
  requested_start_at?: string
  requested_end_at: string
  reason: string
  requested_by?: string
  status: string
  created_at?: string
}

export async function createGuestInvitations(
  guests: GuestInput[],
  guestImages: (File | null | undefined)[] = [],
) {
  const formData = new FormData()
  guests.forEach((guest, index) => {
    formData.append(`guests[${index}]full_name`, guest.full_name)
    formData.append(`guests[${index}]phone_number`, guest.phone_number)
    formData.append(`guests[${index}]password`, guest.password)
    formData.append(`guests[${index}]visit_start_at`, guest.visit_start_at)
    formData.append(`guests[${index}]visit_end_at`, guest.visit_end_at)
    formData.append(`guests[${index}]reason`, guest.reason)
    const image = guestImages[index]
    if (image) {
      formData.append(`guests[${index}]guest_image`, image)
    }
  })

  const { data } = await api.post('/guests/invitations/create/', formData)
  return data
}

export async function getMyGuestInvitations(): Promise<GuestInvitation[]> {
  const { data } = await api.get('/guests/invitations/my/')
  return data.results ?? data.invitations ?? []
}

export async function requestGuestChange(
  invitationId: number,
  payload: {
    change_type: 'POSTPONEMENT' | 'PREPONEMENT' | 'EXTENSION'
    requested_start_at?: string
    requested_end_at: string
    reason: string
  },
) {
  const { data } = await api.post(
    `/guests/invitations/${invitationId}/change-request/`,
    payload,
  )
  return data
}

export async function getPendingGuestInvitations(): Promise<PendingGuestInvitation[]> {
  const { data } = await api.get('/admin/pending-tasks/guest-invitations/')
  return data.results ?? []
}

export async function reviewGuestInvitation(
  invitationId: number,
  payload: { action: 'approve' } | { action: 'reject'; rejection_reason: string },
) {
  const { data } = await api.post(
    `/admin/guest-invitations/${invitationId}/approval/`,
    payload,
  )
  return data
}

export async function getPendingGuestChanges(): Promise<PendingGuestChange[]> {
  const { data } = await api.get('/admin/pending-tasks/guest-visit-changes/')
  return data.results ?? []
}

export async function reviewGuestChange(
  changeRequestId: number,
  payload: { action: 'approve' } | { action: 'reject'; rejection_reason: string },
) {
  const { data } = await api.post(
    `/admin/guest-visit-changes/${changeRequestId}/approval/`,
    payload,
  )
  return data
}
