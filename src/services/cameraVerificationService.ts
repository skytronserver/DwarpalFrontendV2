import { api } from './api'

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

export async function verifyCamera(
  payload: CameraVerificationRequest,
  cameraAccessToken: string
): Promise<CameraVerificationResponse> {
  if (!cameraAccessToken.trim()) {
    throw new Error('This camera is not paired. Pair it before scanning.')
  }

  const { data } = await api.post<CameraVerificationResponse>(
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