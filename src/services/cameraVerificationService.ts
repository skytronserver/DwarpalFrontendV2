import axios from 'axios'
import {
  normalizeCameraDirection,
  type CameraDirection,
} from './cameraPairingService'

const cameraApi = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

const inFlightPairRequests = new Map<string, Promise<ScannerPairSession>>()

export interface ScannerPairSession {
  uniqueId: string
  camera_access_token: string
  access_point_id: number
  direction: CameraDirection
}

export interface CameraVerificationRequest {
  access_point_id: number
  request_id: string
  image_base64: string
  direction: string
}

export type CameraVerificationResponse =
  | {
      success: true
      access_granted: true
      verification_id: string
      employee_id: number
      employee_name: string
      access_point_id: number
      previous_checkpoint_verified: boolean
      message: string
    }
  | {
      success: true
      access_granted: false
      access_point_id: number
      previous_checkpoint_verified: boolean
      message: string
    }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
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

export function pairScannerLink(uniqueId: string): Promise<ScannerPairSession> {
  const trimmedId = uniqueId.trim()
  if (!trimmedId) {
    return Promise.reject(new Error('Scanner link ID is missing.'))
  }

  const existing = inFlightPairRequests.get(trimmedId)
  if (existing) {
    return existing
  }

  const request = cameraApi
    .post<unknown>(
      `/biometrics/camera/scanner-links/${encodeURIComponent(trimmedId)}/pair/`,
      {}
    )
    .then(({ data }) => {
      if (!isRecord(data)) {
        throw new Error('Camera pairing response was invalid.')
      }

      const payload = isRecord(data.data) ? data.data : data
      const cameraAccessToken =
        typeof payload.camera_access_token === 'string'
          ? payload.camera_access_token.trim()
          : ''
      const accessPointId = toPositiveInt(payload.access_point_id)

      if (!cameraAccessToken || accessPointId === undefined) {
        throw new Error(
          'Camera pairing response did not include a valid camera token or access point ID.'
        )
      }

      return {
        uniqueId: trimmedId,
        camera_access_token: cameraAccessToken,
        access_point_id: accessPointId,
        direction: normalizeCameraDirection(payload.direction),
      }
    })
    .finally(() => {
      inFlightPairRequests.delete(trimmedId)
    })

  inFlightPairRequests.set(trimmedId, request)
  return request
}

export async function verifyCamera(
  payload: CameraVerificationRequest,
  cameraAccessToken: string
): Promise<CameraVerificationResponse> {
  if (!cameraAccessToken.trim()) {
    throw new Error('This camera is not paired. Pair it before scanning.')
  }

  const { data } = await cameraApi.post<CameraVerificationResponse>(
    '/biometrics/camera/verify/',
    payload,
    {
      headers: {
        Authorization: `Camera ${cameraAccessToken.trim()}`,
      },
    }
  )
  return data
}