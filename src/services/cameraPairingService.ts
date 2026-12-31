import { api } from './api'

export type CameraDirection = 'ENTRY' | 'EXIT' | 'DEVICE'

export interface CreateScannerLinkRequest {
  name: string
  direction: CameraDirection
  description: string
}

export interface DeviceHistoryItem {
  access_point_id: number
  access_point_name: string
  direction: string
  name: string
  description?: string
  unique_id?: string | null
  hardware_or_browser_id?: string | null
  paired_at?: string | null
  mac_address?: string | null
  latitude?: number | null
  longitude?: number | null
  status: string
  device_token?: string | null
  unpaired_at?: string | null
  unpaired_by_id?: number | null
}

export interface DeviceHistoryResponse {
  paired_devices: DeviceHistoryItem[]
  unpaired_devices: DeviceHistoryItem[]
}

export interface StoredCameraPairing {
  access_point_id: number
  camera_access_token: string
  device_name: string
  direction: CameraDirection
  device_record_id?: number
  binding_id?: number
}

export interface UnpairCameraRequest {
  binding_id: number
  password: string
}

export interface UnpairCandidate {
  deviceId?: number
  bindingId?: number
  label: string
}

export const CAMERA_PAIRING_STORAGE_KEY = 'dwarpal_camera_pairing'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function normalizeCameraDirection(value: unknown): CameraDirection {
  const normalized =
    typeof value === 'string' ? value.trim().toUpperCase() : ''
  if (normalized === 'EXIT') return 'EXIT'
  if (normalized === 'DEVICE') return 'DEVICE'
  return 'ENTRY'
}

export function buildScannerPathFromUniqueId(uniqueId: string): string {
  return `/camera-verification/${encodeURIComponent(uniqueId.trim())}`
}

export function buildScannerUrlFromUniqueId(uniqueId: string): string {
  return `${window.location.origin}${buildScannerPathFromUniqueId(uniqueId)}`
}

export async function createCameraScannerLink(
  accessPointId: number,
  payload: CreateScannerLinkRequest
): Promise<unknown> {
  const { data } = await api.post<unknown>(
    `/biometrics/camera/scanner-links/${accessPointId}/create/`,
    payload
  )
  return data
}

function toPositiveInt(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
    return value
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const parsed = Number(value.trim())
    if (Number.isInteger(parsed) && parsed > 0) return parsed
  }
  return undefined
}

export function getStoredCameraPairing(): StoredCameraPairing | null {
  const raw = localStorage.getItem(CAMERA_PAIRING_STORAGE_KEY)
  if (!raw) return null

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('Saved camera pairing is invalid. Pair this camera again.')
  }

  if (
    !isRecord(parsed) ||
    typeof parsed.access_point_id !== 'number' ||
    !Number.isInteger(parsed.access_point_id) ||
    typeof parsed.camera_access_token !== 'string' ||
    !parsed.camera_access_token.trim() ||
    typeof parsed.device_name !== 'string'
  ) {
    throw new Error('Saved camera pairing is invalid. Pair this camera again.')
  }

  const deviceRecordId = toPositiveInt(parsed.device_record_id)
  const bindingId = toPositiveInt(parsed.binding_id)

  return {
    access_point_id: parsed.access_point_id,
    camera_access_token: parsed.camera_access_token,
    device_name: parsed.device_name,
    direction: normalizeCameraDirection(parsed.direction),
    ...(deviceRecordId !== undefined ? { device_record_id: deviceRecordId } : {}),
    ...(bindingId !== undefined ? { binding_id: bindingId } : {}),
  }
}

export function clearStoredCameraPairing(accessPointId?: number): void {
  if (accessPointId === undefined) {
    localStorage.removeItem(CAMERA_PAIRING_STORAGE_KEY)
    return
  }

  try {
    const existing = getStoredCameraPairing()
    if (existing && existing.access_point_id === accessPointId) {
      localStorage.removeItem(CAMERA_PAIRING_STORAGE_KEY)
    }
  } catch {
    localStorage.removeItem(CAMERA_PAIRING_STORAGE_KEY)
  }
}

export async function unpairCamera(
  deviceId: number,
  payload: UnpairCameraRequest
): Promise<unknown> {
  const { data } = await api.post<unknown>(
    `/biometrics/devices/${deviceId}/unpair/`,
    payload
  )
  return data
}

export async function getCameraDeviceHistory(
  accessPointId?: number
): Promise<DeviceHistoryResponse> {
  const { data } = await api.get<DeviceHistoryResponse>(
    '/biometrics/camera/device-history/',
    accessPointId !== undefined
      ? { params: { access_point_id: accessPointId } }
      : undefined
  )
  return {
    paired_devices: Array.isArray(data?.paired_devices)
      ? data.paired_devices
      : [],
    unpaired_devices: Array.isArray(data?.unpaired_devices)
      ? data.unpaired_devices
      : [],
  }
}
