import { api } from './api'

export type CameraDirection = 'ENTRY' | 'EXIT'

export interface PairCameraRequest {
  pairing_code: string
  direction: CameraDirection
  device_id: string
  device_name: string
}

export interface CameraPairingStatusResponse {
  access_point_id: number
  paired: boolean
  device_name: string
  expires_at: string
}

export interface RegenerateCameraPairingCodeResponse {
  pairing_code: string
  qr_payload: string
  expires_at: string
}

export interface StoredCameraPairing {
  access_point_id: number
  camera_access_token: string
  device_name: string
  direction: CameraDirection
}

export const CAMERA_PAIRING_STORAGE_KEY = 'dwarpal_camera_pairing'
export const CAMERA_DEVICE_ID_STORAGE_KEY = 'dwarpal_camera_device_id'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function normalizeCameraDirection(value: unknown): CameraDirection {
  return typeof value === 'string' && value.trim().toUpperCase() === 'EXIT'
    ? 'EXIT'
    : 'ENTRY'
}

export function getOrCreateCameraDeviceId(): string {
  try {
    const existing = localStorage.getItem(CAMERA_DEVICE_ID_STORAGE_KEY)
    if (existing && existing.trim()) {
      return existing.trim()
    }
    const created = crypto.randomUUID()
    localStorage.setItem(CAMERA_DEVICE_ID_STORAGE_KEY, created)
    return created
  } catch {
    return crypto.randomUUID()
  }
}

export async function getCameraPairingStatus(
  accessPointId: number
): Promise<CameraPairingStatusResponse> {
  const { data } = await api.get<CameraPairingStatusResponse>(
    `/biometrics/camera/access-points/${accessPointId}/`
  )
  return data
}

export async function regenerateCameraPairingCode(
  accessPointId: number
): Promise<RegenerateCameraPairingCodeResponse> {
  const { data } = await api.post<RegenerateCameraPairingCodeResponse>(
    `/biometrics/camera/access-points/${accessPointId}/regenerate/`
  )
  return data
}

export async function pairCamera(
  payload: PairCameraRequest
): Promise<unknown> {
  const { data } = await api.post<unknown>(
    '/biometrics/camera/pair/',
    payload
  )
  return data
}

export function parseCameraPairingResponse(
  response: unknown,
  deviceName: string,
  fallbackDirection: CameraDirection = 'ENTRY'
): StoredCameraPairing {
  if (!isRecord(response)) {
    throw new Error('Pairing response was invalid.')
  }

  if (
    typeof response.access_point_id !== 'number' ||
    !Number.isInteger(response.access_point_id) ||
    typeof response.camera_access_token !== 'string' ||
    !response.camera_access_token.trim()
  ) {
    throw new Error(
      'Pairing response must include access_point_id and camera_access_token.'
    )
  }

  return {
    access_point_id: response.access_point_id,
    camera_access_token: response.camera_access_token.trim(),
    device_name:
      typeof response.device_name === 'string' && response.device_name.trim()
        ? response.device_name.trim()
        : deviceName,
    direction: normalizeCameraDirection(response.direction ?? fallbackDirection),
  }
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

  return {
    access_point_id: parsed.access_point_id,
    camera_access_token: parsed.camera_access_token,
    device_name: parsed.device_name,
    direction: normalizeCameraDirection(parsed.direction),
  }
}

export function saveCameraPairing(pairing: StoredCameraPairing): void {
  localStorage.setItem(CAMERA_PAIRING_STORAGE_KEY, JSON.stringify(pairing))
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

export function buildCameraVerificationPath(
  pairing: StoredCameraPairing
): string {
  const params = new URLSearchParams({
    access_point_id: String(pairing.access_point_id),
    direction: pairing.direction,
    device_name: pairing.device_name,
  })
  return `/camera-verification/${encodeURIComponent(pairing.camera_access_token)}?${params.toString()}`
}

export async function unpairCamera(
  accessPointId: number
): Promise<unknown> {
  const { data } = await api.post<unknown>(
    `/biometrics/camera/access-points/${accessPointId}/unpair/`
  )
  return data
}