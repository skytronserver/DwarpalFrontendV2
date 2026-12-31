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

export interface CameraVerificationResponse {
  access_granted: boolean
  face_matched?: boolean
  user_name?: string | null
  reason?: string
}

const REASON_MESSAGES: Record<string, string> = {
  LIVENESS_AND_ACCESS_AUTHORIZATION_REQUIRED:
    'Face recognised, but opening doors by face alone is switched off on this server.',
  IDENTIFICATION_UNAVAILABLE: 'Face recognition is not available right now. Please try again.',
  NO_ENROLLED_USERS: 'No faces are registered for this organization yet.',
  AMBIGUOUS_FACE_MATCH: 'The face was not clear enough. Please try again.',
  ON_LEAVE: 'You are on approved leave.',
  OUTSIDE_SHIFT: 'You are outside your shift time.',
  NO_ACCESS_PERMISSION: 'You do not have permission for this access point.',
  MANUALLY_UNASSIGNED: 'Your permission for this access point was removed.',
  WRONG_ROUTE_SEQUENCE: 'Please pass the earlier access points of your route first.',
  INELIGIBLE_USER_OR_POINT: 'This account or access point is not active.',
  VISIT_NOT_ACTIVE: 'Your visit is not active right now.',
}

/** Turns the server's answer code into a sentence for the person at the door. */
export function describeReason(reason?: string): string {
  if (!reason) return 'Access denied.'
  const known = REASON_MESSAGES[reason]
  if (known) return known
  // Some answers are already sentences; the rest are codes such as SHIFT_NOT_ASSIGNED.
  if (!/^[A-Z0-9_]+$/.test(reason)) return reason
  const text = reason.replaceAll('_', ' ').toLowerCase()
  return `${text[0].toUpperCase()}${text.slice(1)}.`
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