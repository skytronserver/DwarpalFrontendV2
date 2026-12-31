import { api } from './api'

export type AccessPointAction = 'create' | 'update' | 'activate' | 'deactivate' | 'delete'
export type DevicePosition = 'ENTRY' | 'EXIT' | 'DEVICE'

export interface TaggedDevice {
  name: string
  description: string
  unique_id?: string | null
  paired: boolean
  paired_at: string | null
  last_seen_at: string | null
  online: boolean
}

export type UnlockStatus = 'waiting' | 'sent' | 'opened' | 'not_confirmed' | 'not_delivered'

export interface DoorUnlock {
  id: number
  access_point_id: number
  access_point_name: string
  source: 'remote' | 'face'
  source_label: string
  person_name: string
  status: UnlockStatus
  created_at: string
  opened_at: string | null
}

export interface AccessPointChange {
  id: number
  access_point_id: number
  access_point_name: string
  action: AccessPointAction
  action_label: string
  before: Record<string, unknown>
  after: Record<string, unknown>
  reason: string
  status: string
  requested_by: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  rejection_reason: string
  created_at: string
}

export interface AccessPoint {
  id: number
  name: string
  point_type: string
  point_type_label: string
  description: string
  is_active: boolean
  created_at: string
  used_by_routes: (string | { id?: number; department_name?: string; version?: number })[]
  pending_change: AccessPointChange | null
  older_camera_paired: boolean
  devices: {
    entry_camera: TaggedDevice | null
    exit_camera: TaggedDevice | null
    lock_device: TaggedDevice | null
  }
}

export interface AccessPointChangeRequest {
  action: Exclude<AccessPointAction, 'create'>
  name?: string
  description?: string
  reason?: string
}

export async function getAccessPoints(): Promise<AccessPoint[]> {
  const { data } = await api.get<{ results: AccessPoint[] }>('/tech-admin/access-points/')
  return data.results
}

export async function getAccessPointHistory(params?: {
  access_point_id?: number
  status?: string
}): Promise<AccessPointChange[]> {
  const { data } = await api.get<{ results: AccessPointChange[] }>(
    '/tech-admin/access-points/history/',
    { params }
  )
  return data.results
}

export async function changeAccessPoint(
  id: number,
  payload: AccessPointChangeRequest
): Promise<{ applied: boolean; message: string }> {
  const { data } = await api.post(`/tech-admin/access-points/${id}/changes/`, payload)
  return data
}

export async function reviewAccessPointChange(
  changeId: number,
  action: 'approve' | 'reject',
  rejectionReason = ''
): Promise<void> {
  await api.post(`/admin/access-point-changes/${changeId}/approval/`, {
    action,
    ...(action === 'reject' ? { rejection_reason: rejectionReason } : {}),
  })
}

export async function untagDevice(id: number, direction: DevicePosition): Promise<void> {
  await api.post(`/biometrics/camera/scanner-links/${id}/untag/`, { direction })
}

/** Opens the door for 5 seconds. Tech Admin only. */
export async function unlockDoor(id: number): Promise<DoorUnlock> {
  const { data } = await api.post<{ unlock: DoorUnlock }>(`/biometrics/devices/${id}/unlock/`, {})
  return data.unlock
}

export async function getDoorUnlocks(id?: number): Promise<DoorUnlock[]> {
  const { data } = await api.get<{ results: DoorUnlock[] }>('/biometrics/devices/unlocks/', {
    params: { id },
  })
  return data.results
}
