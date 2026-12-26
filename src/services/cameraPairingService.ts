import { api } from './api'

export interface PairCameraRequest {
  pairing_code: string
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
}

export const CAMERA_PAIRING_STORAGE_KEY = 'dwarpal_camera_pairing'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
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
  deviceName: string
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
    camera_access_token: response.camera_access_token,
    device_name:
      typeof response.device_name === 'string'
        ? response.device_name
        : deviceName,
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
  }
}

export function saveCameraPairing(pairing: StoredCameraPairing): void {
  localStorage.setItem(CAMERA_PAIRING_STORAGE_KEY, JSON.stringify(pairing))
}

export async function unpairCamera(
  accessPointId: number
): Promise<unknown> {
  const { data } = await api.post<unknown>(
    `/biometrics/camera/access-points/${accessPointId}/unpair/`
  )
  return data
}