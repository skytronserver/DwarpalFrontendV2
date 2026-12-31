import { api } from './api'

export type CameraDirection = 'ENTRY' | 'EXIT' | 'DEVICE'

export interface CreateScannerLinkRequest {
  name: string
  direction: CameraDirection
  description: string
}

export interface ScannerLinksItem {
  access_point_id: number
  access_point_name: string
  point_type?: string
  description?: string
  is_active?: boolean
  entry_id: string | null
  exit_id: string | null
  device_id: string | null
}

export interface ScannerLinksResponse {
  results?: ScannerLinksItem[]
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

export interface CreatedScannerLinkResult {
  accessPointId: number
  name: string
  direction: CameraDirection
  generatedUrl: string
  openPath?: string
  pairing?: StoredCameraPairing
  raw: Record<string, unknown>
}

export interface CameraPairingBindingSummary {
  id?: number
  unique_id?: string
  binding_id?: number
  device_id?: number
  device_name?: string
  direction?: string
  is_active?: boolean
  paired_at?: string
  expires_at?: string
  device?: {
    id?: number
    device_id?: number | string
    device_name?: string
    name?: string
  }
  [key: string]: unknown
}

export interface CameraPairingStatusResponse {
  access_point_id: number
  unique_id?: string
  paired: boolean
  device_name: string
  expires_at: string
  id?: number
  device_id?: number | string
  binding_id?: number
  direction?: string
  paired_at?: string
  device?: {
    id?: number
    device_id?: number | string
    device_name?: string
    name?: string
  }
  binding?: {
    id?: number
    binding_id?: number
    device_id?: number
    direction?: string
    is_active?: boolean
  }
  bindings?: CameraPairingBindingSummary[]
  [key: string]: unknown
}

export interface CameraBindingRow {
  deviceId?: number
  uniqueId?: string
  deviceIdentifier?: string
  bindingId?: number
  deviceName: string
  direction: string
  isActive?: boolean
  expiresAt?: string
  pairedAt?: string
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

export async function getCameraPairingStatus(
  accessPointId: number
): Promise<CameraPairingStatusResponse> {
  const { data } = await api.get<CameraPairingStatusResponse>(
    `/biometrics/camera/access-points/${accessPointId}/`
  )
  return data
}

export async function getCameraScannerLinks(
  accessPointId?: number
): Promise<ScannerLinksItem[]> {
  const { data } = await api.get<ScannerLinksResponse | ScannerLinksItem[]>(
    '/biometrics/camera/scanner-links/',
    accessPointId !== undefined
      ? { params: { access_point_id: accessPointId } }
      : undefined
  )
  if (Array.isArray(data)) return data
  return Array.isArray(data?.results) ? data.results : []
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

function readFirstNonEmptyString(
  obj: Record<string, unknown>,
  keys: string[]
): string | undefined {
  for (const key of keys) {
    const value = obj[key]
    if (typeof value === 'string' && value.trim()) {
      return value.trim()
    }
  }
  return undefined
}

export function parseScannerLinkResponse(
  response: unknown,
  fallbackName: string,
  fallbackDirection: CameraDirection = 'ENTRY',
  fallbackAccessPointId?: number
): CreatedScannerLinkResult {
  if (!isRecord(response)) {
    throw new Error('Scanner link response was invalid.')
  }

  const data = isRecord(response.data) ? response.data : response

  const accessPointObj = isRecord(data.access_point)
    ? data.access_point
    : undefined
  const deviceObj = isRecord(data.device) ? data.device : undefined
  const bindingObj = isRecord(data.binding) ? data.binding : undefined

  const accessPointId = toPositiveInt(
    data.access_point_id ??
      accessPointObj?.id ??
      bindingObj?.access_point_id ??
      fallbackAccessPointId
  )
  const cameraToken = readFirstNonEmptyString(data, [
    'camera_access_token',
    'camera_token',
    'access_token',
    'token',
  ])
  const deviceName =
    readFirstNonEmptyString(data, ['device_name', 'name']) ??
    (accessPointObj
      ? readFirstNonEmptyString(accessPointObj, ['name'])
      : undefined) ??
    fallbackName
  const direction = normalizeCameraDirection(
    data.direction ?? bindingObj?.direction ?? fallbackDirection
  )
  const deviceRecordId = toPositiveInt(
    data.device_record_id ?? data.device_id ?? deviceObj?.id ?? data.id
  )
  const bindingId = toPositiveInt(
    data.binding_id ?? bindingObj?.binding_id ?? bindingObj?.id
  )

  const uniqueId = readFirstNonEmptyString(data, ['unique_id', 'uniqueId'])

  const pairing: StoredCameraPairing | undefined =
    accessPointId !== undefined && cameraToken
      ? {
          access_point_id: accessPointId,
          camera_access_token: cameraToken,
          device_name: deviceName,
          direction,
          ...(deviceRecordId !== undefined
            ? { device_record_id: deviceRecordId }
            : {}),
          ...(bindingId !== undefined ? { binding_id: bindingId } : {}),
        }
      : undefined

  const rawUrl = readFirstNonEmptyString(data, [
    'scanner_url',
    'verification_url',
    'camera_url',
    'pair_url',
    'url',
    'link',
    'qr_payload',
  ])

  const uniqueIdPath = uniqueId
    ? buildScannerPathFromUniqueId(uniqueId)
    : undefined

  const computedPath =
    uniqueIdPath ?? (pairing ? buildCameraVerificationPath(pairing) : undefined)

  let generatedUrl = rawUrl ?? ''
  let openPath = computedPath

  if (!generatedUrl && computedPath) {
    generatedUrl = `${window.location.origin}${computedPath}`
  } else if (rawUrl && !openPath) {
    if (rawUrl.startsWith('/')) {
      openPath = rawUrl
      generatedUrl = `${window.location.origin}${rawUrl}`
    } else if (/^https?:\/\//i.test(rawUrl)) {
      try {
        const parsed = new URL(rawUrl)
        if (parsed.origin === window.location.origin) {
          openPath = `${parsed.pathname}${parsed.search}${parsed.hash}`
        }
      } catch {
        // Keep rawUrl as external URL
      }
    }
  }

  if (!generatedUrl) {
    throw new Error(
      'Scanner link response did not include a unique ID, URL, or camera token.'
    )
  }

  return {
    accessPointId: accessPointId ?? fallbackAccessPointId ?? 0,
    name: deviceName,
    direction,
    generatedUrl,
    openPath,
    pairing,
    raw: data,
  }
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

export function extractCameraBindingRows(
  status: CameraPairingStatusResponse | null | undefined
): CameraBindingRow[] {
  if (!status) return []

  const rows: CameraBindingRow[] = []

  if (Array.isArray(status.bindings)) {
    for (const item of status.bindings) {
      if (!isRecord(item)) continue
      const deviceObj = isRecord(item.device) ? item.device : undefined
      const deviceId = toPositiveInt(
        item.device_id ?? deviceObj?.id ?? status.device_id
      )
      const bindingId = toPositiveInt(item.binding_id ?? item.id)
      const rawIdentifier =
        deviceObj?.device_id ?? item.device_id ?? status.device_id
      const deviceName =
        (typeof item.device_name === 'string' && item.device_name) ||
        (typeof deviceObj?.device_name === 'string' && deviceObj.device_name) ||
        (typeof deviceObj?.name === 'string' && deviceObj.name) ||
        status.device_name ||
        'Camera'
      const direction =
        typeof item.direction === 'string' && item.direction
          ? item.direction
          : typeof status.direction === 'string'
            ? status.direction
            : ''
      const uniqueId =
        typeof item.unique_id === 'string' && item.unique_id.trim()
          ? item.unique_id.trim()
          : undefined
      rows.push({
        deviceId,
        uniqueId,
        deviceIdentifier:
          rawIdentifier !== undefined && rawIdentifier !== null
            ? String(rawIdentifier)
            : undefined,
        bindingId,
        deviceName,
        direction,
        isActive:
          typeof item.is_active === 'boolean' ? item.is_active : undefined,
        expiresAt:
          typeof item.expires_at === 'string'
            ? item.expires_at
            : status.expires_at || undefined,
        pairedAt:
          typeof item.paired_at === 'string'
            ? item.paired_at
            : typeof status.paired_at === 'string'
              ? status.paired_at
              : undefined,
      })
    }
  }

  if (rows.length === 0 && status.paired) {
    const deviceObj = isRecord(status.device) ? status.device : undefined
    const bindingObj = isRecord(status.binding) ? status.binding : undefined
    const deviceId = toPositiveInt(
      status.device_id ??
        deviceObj?.id ??
        bindingObj?.device_id ??
        status.id
    )
    const bindingId = toPositiveInt(
      status.binding_id ?? bindingObj?.binding_id ?? bindingObj?.id
    )
    const rawIdentifier =
      deviceObj?.device_id ?? status.device_id ?? deviceId
    const uniqueId =
      typeof status.unique_id === 'string' && status.unique_id.trim()
        ? status.unique_id.trim()
        : undefined
    rows.push({
      deviceId,
      uniqueId,
      deviceIdentifier:
        rawIdentifier !== undefined && rawIdentifier !== null
          ? String(rawIdentifier)
          : undefined,
      bindingId,
      deviceName:
        status.device_name ||
        (typeof deviceObj?.device_name === 'string' && deviceObj.device_name) ||
        (typeof deviceObj?.name === 'string' && deviceObj.name) ||
        'Camera',
      direction:
        (typeof bindingObj?.direction === 'string' && bindingObj.direction) ||
        (typeof status.direction === 'string' && status.direction) ||
        '',
      isActive:
        typeof bindingObj?.is_active === 'boolean'
          ? bindingObj.is_active
          : undefined,
      expiresAt: status.expires_at || undefined,
      pairedAt:
        typeof status.paired_at === 'string' ? status.paired_at : undefined,
    })
  }

  return rows
}

export function extractUnpairCandidates(
  status: unknown,
  stored?: StoredCameraPairing | null
): UnpairCandidate[] {
  const candidates: UnpairCandidate[] = []

  if (isRecord(status)) {
    const statusRecord = status as Record<string, unknown>
    if (Array.isArray(statusRecord.bindings)) {
      for (const item of statusRecord.bindings) {
        if (!isRecord(item)) continue
        const deviceObj = isRecord(item.device) ? item.device : undefined
        const deviceId = toPositiveInt(
          item.device_id ?? deviceObj?.id ?? statusRecord.device_id
        )
        const bindingId = toPositiveInt(item.binding_id ?? item.id)
        const name =
          (typeof item.device_name === 'string' && item.device_name) ||
          (typeof deviceObj?.device_name === 'string' && deviceObj.device_name) ||
          (typeof deviceObj?.name === 'string' && deviceObj.name) ||
          (typeof statusRecord.device_name === 'string' && statusRecord.device_name) ||
          'Camera'
        const dir =
          typeof item.direction === 'string' && item.direction
            ? ` (${item.direction})`
            : ''
        if (deviceId !== undefined || bindingId !== undefined) {
          candidates.push({
            deviceId,
            bindingId,
            label: `${name}${dir}${bindingId ? ` · Binding #${bindingId}` : ''}`,
          })
        }
      }
    }

    if (candidates.length === 0) {
      const deviceObj = isRecord(statusRecord.device) ? statusRecord.device : undefined
      const bindingObj = isRecord(statusRecord.binding)
        ? statusRecord.binding
        : undefined
      const deviceId = toPositiveInt(
        statusRecord.device_id ??
          deviceObj?.id ??
          bindingObj?.device_id ??
          statusRecord.id ??
          stored?.device_record_id
      )
      const bindingId = toPositiveInt(
        statusRecord.binding_id ??
          bindingObj?.binding_id ??
          bindingObj?.id ??
          stored?.binding_id
      )
      if (deviceId !== undefined || bindingId !== undefined) {
        const name =
          (typeof statusRecord.device_name === 'string' &&
            statusRecord.device_name) ||
          stored?.device_name ||
          'Camera'
        candidates.push({
          deviceId,
          bindingId,
          label: `${name}${bindingId ? ` · Binding #${bindingId}` : ''}`,
        })
      }
    }
  } else if (
    stored &&
    (stored.device_record_id !== undefined || stored.binding_id !== undefined)
  ) {
    candidates.push({
      deviceId: stored.device_record_id,
      bindingId: stored.binding_id,
      label: `${stored.device_name}${stored.binding_id ? ` · Binding #${stored.binding_id}` : ''}`,
    })
  }

  return candidates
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

export async function unpairAccessPointDevice(
  accessPointId: number,
  deviceToken: string
): Promise<{ success?: boolean; message?: string }> {
  const { data } = await api.post<{ success?: boolean; message?: string }>(
    `/biometrics/camera/access-point/${accessPointId}/unpair/${encodeURIComponent(deviceToken.trim())}/`,
    {}
  )
  return data
}