import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Camera, Check, Copy, ExternalLink, Link2, Unlink } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getApiError } from '../services/api'
import {
  buildScannerPathFromUniqueId,
  buildScannerUrlFromUniqueId,
  clearStoredCameraPairing,
  createCameraScannerLink,
  extractCameraBindingRows,
  getCameraDeviceHistory,
  getCameraPairingStatus,
  getCameraScannerLinks,
  parseScannerLinkResponse,
  unpairAccessPointDevice,
  type CameraDirection,
  type CameraPairingStatusResponse,
  type DeviceHistoryItem,
  type ScannerLinksItem,
} from '../services/cameraPairingService'
import {
  getAccessPointsDropdown,
  type AccessPointDropdownItem,
} from '../services/techAdminService'

const DIRECTION_OPTIONS: Array<{
  value: CameraDirection
  label: string
  shortLabel: string
}> = [
  { value: 'ENTRY', label: 'ENTRY — Entry Camera', shortLabel: 'Entry Camera' },
  { value: 'EXIT', label: 'EXIT — Exit Camera', shortLabel: 'Exit Camera' },
  { value: 'DEVICE', label: 'DEVICE — Device (ESP32)', shortLabel: 'Device (ESP32)' },
]

function getDirectionBadgeClasses(direction: CameraDirection): string {
  if (direction === 'EXIT') return 'bg-amber-50 text-amber-700 border-amber-200'
  if (direction === 'DEVICE') return 'bg-sky-50 text-sky-700 border-sky-200'
  return 'bg-[#e9f7f0] text-[#058c59] border-[#b9e8d2]'
}

function getIdForDirection(
  links: ScannerLinksItem | null,
  dir: CameraDirection
): string | null {
  if (!links) return null
  if (dir === 'ENTRY') return links.entry_id
  if (dir === 'EXIT') return links.exit_id
  return links.device_id
}

function getMissingDirections(links: ScannerLinksItem | null): CameraDirection[] {
  return DIRECTION_OPTIONS.map((opt) => opt.value).filter(
    (dir) => !getIdForDirection(links, dir)
  )
}

interface ConfiguredScannerUrl {
  direction: CameraDirection
  label: string
  token: string
  url: string
  openPath: string
}

function buildConfiguredUrls(
  links: ScannerLinksItem | null
): ConfiguredScannerUrl[] {
  if (!links) return []

  const items: ConfiguredScannerUrl[] = []
  for (const option of DIRECTION_OPTIONS) {
    const token = getIdForDirection(links, option.value)
    if (!token) continue
    items.push({
      direction: option.value,
      label: option.shortLabel,
      token,
      url: buildScannerUrlFromUniqueId(token),
      openPath: buildScannerPathFromUniqueId(token),
    })
  }
  return items
}

function mergeCreatedToken(
  existing: ScannerLinksItem | null,
  accessPointId: number,
  accessPointName: string,
  dir: CameraDirection,
  token: string
): ScannerLinksItem {
  const base: ScannerLinksItem = existing ?? {
    access_point_id: accessPointId,
    access_point_name: accessPointName,
    entry_id: null,
    exit_id: null,
    device_id: null,
  }
  return {
    ...base,
    entry_id: dir === 'ENTRY' ? token : base.entry_id,
    exit_id: dir === 'EXIT' ? token : base.exit_id,
    device_id: dir === 'DEVICE' ? token : base.device_id,
  }
}

export default function CameraPairingPage() {
  const [accessPoints, setAccessPoints] = useState<AccessPointDropdownItem[]>([])
  const [selectedAccessPointId, setSelectedAccessPointId] = useState('')
  const [isLoadingAccessPoints, setIsLoadingAccessPoints] = useState(true)
  const [isCheckingStatus, setIsCheckingStatus] = useState(false)
  const [pairingStatus, setPairingStatus] =
    useState<CameraPairingStatusResponse | null>(null)

  const [name, setName] = useState('')
  const [direction, setDirection] = useState<CameraDirection>('ENTRY')
  const [description, setDescription] = useState('')
  const [isPairing, setIsPairing] = useState(false)
  const [isLoadingLinks, setIsLoadingLinks] = useState(false)
  const [unpairingToken, setUnpairingToken] = useState<string | null>(null)
  const [scannerLinks, setScannerLinks] = useState<ScannerLinksItem | null>(null)
  const [pairedDevices, setPairedDevices] = useState<DeviceHistoryItem[]>([])
  const [isFormOpen, setIsFormOpen] = useState(true)
  const [copiedValue, setCopiedValue] = useState('')

  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const refreshScannerLinks = useCallback(
    async (accessPointId: number, autoCloseWhenPresent = true) => {
      setIsLoadingLinks(true)
      try {
        const [items, history] = await Promise.all([
          getCameraScannerLinks(accessPointId),
          getCameraDeviceHistory(accessPointId).catch(() => ({
            paired_devices: [] as DeviceHistoryItem[],
            unpaired_devices: [] as DeviceHistoryItem[],
          })),
        ])
        const match =
          items.find((item) => item.access_point_id === accessPointId) ??
          items[0] ??
          null
        setScannerLinks(match)
        setPairedDevices(history.paired_devices)
        const missing = getMissingDirections(match)
        if (missing.length > 0) {
          setDirection((prev) => (missing.includes(prev) ? prev : missing[0]))
        }
        if (autoCloseWhenPresent) {
          const hasAnyLink = Boolean(
            match?.entry_id || match?.exit_id || match?.device_id
          )
          setIsFormOpen(!hasAnyLink)
        }
      } catch (err) {
        setError(getApiError(err, 'Failed to load scanner links.'))
      } finally {
        setIsLoadingLinks(false)
      }
    },
    []
  )

  useEffect(() => {
    let active = true

    getAccessPointsDropdown()
      .then(async (items) => {
        if (!active) return
        setAccessPoints(items)
        if (items.length > 0) {
          const first = items[0]
          setSelectedAccessPointId(String(first.id))
          setName(first.name)
          setIsLoadingLinks(true)
          try {
            const [linkItems, history] = await Promise.all([
              getCameraScannerLinks(first.id),
              getCameraDeviceHistory(first.id).catch(() => ({
                paired_devices: [] as DeviceHistoryItem[],
                unpaired_devices: [] as DeviceHistoryItem[],
              })),
            ])
            if (!active) return
            const match =
              linkItems.find((item) => item.access_point_id === first.id) ??
              linkItems[0] ??
              null
            setScannerLinks(match)
            setPairedDevices(history.paired_devices)
            const missing = getMissingDirections(match)
            if (missing.length > 0) {
              setDirection(missing[0])
            }
            const hasAnyLink = Boolean(
              match?.entry_id || match?.exit_id || match?.device_id
            )
            setIsFormOpen(!hasAnyLink)
          } catch (err) {
            if (active) {
              setScannerLinks(null)
              setPairedDevices([])
              setIsFormOpen(true)
              setError(getApiError(err, 'Failed to load scanner links.'))
            }
          } finally {
            if (active) setIsLoadingLinks(false)
          }
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(getApiError(err, 'Failed to load access points.'))
        }
      })
      .finally(() => {
        if (active) setIsLoadingAccessPoints(false)
      })

    return () => {
      active = false
    }
  }, [])

  const handleCheckStatus = async () => {
    const accessPointId = Number(selectedAccessPointId)
    if (!Number.isInteger(accessPointId) || accessPointId <= 0) {
      setError('Select an access point first.')
      return
    }

    setError('')
    setNotice('')
    setPairingStatus(null)
    setIsCheckingStatus(true)

    try {
      const [status, history] = await Promise.all([
        getCameraPairingStatus(accessPointId),
        getCameraDeviceHistory(accessPointId).catch(() => null),
      ])
      setPairingStatus(status)
      if (history) {
        setPairedDevices(history.paired_devices)
      }
    } catch (err) {
      setError(getApiError(err, 'Camera status request failed.'))
    } finally {
      setIsCheckingStatus(false)
    }
  }

  const handleUnpairDevice = async (
    deviceAccessPointId: number,
    deviceToken: string,
    dir: CameraDirection
  ) => {
    setError('')
    setNotice('')
    setUnpairingToken(deviceToken)

    try {
      const response = await unpairAccessPointDevice(
        deviceAccessPointId,
        deviceToken
      )
      clearStoredCameraPairing(deviceAccessPointId)
      setPairingStatus(null)
      setNotice(response?.message || `${dir} device unpaired.`)
      await refreshScannerLinks(deviceAccessPointId, true)
    } catch (err) {
      setError(getApiError(err, 'Failed to unpair device.'))
      void refreshScannerLinks(deviceAccessPointId, false)
    } finally {
      setUnpairingToken(null)
    }
  }

  const handlePairSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const accessPointId = Number(selectedAccessPointId)
    if (!Number.isInteger(accessPointId) || accessPointId <= 0) {
      setError('Select an access point first.')
      return
    }

    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Name is required.')
      return
    }

    setError('')
    setNotice('')
    setCopiedValue('')
    setIsPairing(true)

    try {
      const response = await createCameraScannerLink(accessPointId, {
        name: trimmedName,
        direction,
        description: description.trim(),
      })

      const parsed = parseScannerLinkResponse(
        response,
        trimmedName,
        direction,
        accessPointId
      )

      const rawUniqueId =
        typeof parsed.raw.unique_id === 'string' && parsed.raw.unique_id.trim()
          ? parsed.raw.unique_id.trim()
          : undefined

      if (rawUniqueId) {
        const selectedAp = accessPoints.find(
          (item) => item.id === accessPointId
        )
        setScannerLinks((prev) =>
          mergeCreatedToken(
            prev,
            accessPointId,
            selectedAp?.name ?? trimmedName,
            direction,
            rawUniqueId
          )
        )
      }

      setIsFormOpen(false)
      setDescription('')
      setNotice(`${direction} scanner URL generated.`)
      void refreshScannerLinks(accessPointId, true)
    } catch (err) {
      const apiError = getApiError(err, '')
      setError(
        apiError ||
          (err instanceof Error ? err.message : 'Camera pairing failed.')
      )
    } finally {
      setIsPairing(false)
    }
  }

  const handleCopyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedValue(value)
      setNotice(`${label} copied.`)
    } catch {
      setError(`Could not copy the ${label.toLowerCase()}. Copy it manually.`)
    }
  }

  const selectedAccessPoint = accessPoints.find(
    (item) => String(item.id) === selectedAccessPointId
  )
  const configuredUrls = buildConfiguredUrls(scannerLinks)
  const missingDirections = getMissingDirections(scannerLinks)
  const availableDirectionOptions = DIRECTION_OPTIONS.filter((opt) =>
    missingDirections.includes(opt.value)
  )
  const isBusy =
    isCheckingStatus ||
    isPairing ||
    isLoadingLinks ||
    unpairingToken !== null

  return (
    <div className="w-full space-y-6 p-6">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
          Camera Pairing
        </h1>
        <p className="mt-1 text-xs text-[#6b7280]">
          Select an access point, enter scanner details, and generate a camera
          pairing URL.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      <section className="max-w-2xl rounded-xl border border-[#e5e7eb] bg-white p-6">
        <div className="mb-5 flex items-center gap-3 border-b border-[#f1f5f9] pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e9f7f0] text-[#058c59]">
            <Camera size={19} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#111827]">
              Pair an Access Point Camera or Device
            </h2>
            <p className="text-[11px] text-[#6b7280]">
              Select the physical access point and configure the scanner link.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="camera-access-point"
              className="mb-1 block text-xs font-medium text-[#374151]"
            >
              Access Point
            </label>
            <select
              id="camera-access-point"
              value={selectedAccessPointId}
              onChange={(event) => {
                const nextId = event.target.value
                setSelectedAccessPointId(nextId)
                const matched = accessPoints.find(
                  (item) => String(item.id) === nextId
                )
                if (matched) {
                  setName(matched.name)
                }
                setPairingStatus(null)
                setScannerLinks(null)
                setPairedDevices([])
                setCopiedValue('')
                setError('')
                setNotice('')
                const parsedId = Number(nextId)
                if (Number.isInteger(parsedId) && parsedId > 0) {
                  void refreshScannerLinks(parsedId, true)
                } else {
                  setIsFormOpen(true)
                }
              }}
              disabled={isLoadingAccessPoints || accessPoints.length === 0}
              className="w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59] disabled:bg-slate-50"
            >
              <option value="">
                {isLoadingAccessPoints
                  ? 'Loading access points...'
                  : accessPoints.length === 0
                    ? 'No access points available'
                    : 'Select an access point'}
              </option>
              {accessPoints.map((accessPoint) => (
                <option key={accessPoint.id} value={accessPoint.id}>
                  #{accessPoint.id} — {accessPoint.name}
                </option>
              ))}
            </select>
          </div>

          {isLoadingLinks && configuredUrls.length === 0 ? (
            <p className="text-xs text-[#6b7280]">Loading scanner URLs...</p>
          ) : null}

          {configuredUrls.length > 0 && (
            <div className="space-y-3">
              {configuredUrls.map((item) => {
                const pairedDevice = pairedDevices.find(
                  (d) =>
                    Boolean(d.device_token) &&
                    ((d.unique_id && d.unique_id === item.token) ||
                      d.direction?.toUpperCase() === item.direction)
                )
                const deviceToken = pairedDevice?.device_token ?? ''

                return (
                  <div
                    key={`${item.direction}-${item.token}`}
                    className="rounded-lg border border-[#b9e8d2] bg-[#f2fbf6] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-[#111827]">
                          {item.label} URL
                        </h3>
                        <p className="mt-0.5 text-xs text-[#4b5563]">
                          Access Point #{selectedAccessPointId}
                          {selectedAccessPoint?.name
                            ? ` · ${selectedAccessPoint.name}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            deviceToken
                              ? 'border-[#b9e8d2] bg-white text-[#058c59]'
                              : 'border-[#e5e7eb] bg-white text-[#6b7280]'
                          }`}
                        >
                          {deviceToken ? 'Paired' : 'Not paired'}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getDirectionBadgeClasses(
                            item.direction
                          )}`}
                        >
                          {item.direction}
                        </span>
                      </div>
                    </div>

                    {pairedDevice?.hardware_or_browser_id && (
                      <p className="mt-1.5 text-[11px] text-[#4b5563]">
                        Connection: {pairedDevice.hardware_or_browser_id}
                        {pairedDevice.paired_at
                          ? ` · Paired ${new Date(pairedDevice.paired_at).toLocaleString()}`
                          : ''}
                      </p>
                    )}

                    <code className="mt-3 block break-all rounded-md bg-white px-3 py-2 text-[11px] text-[#055e3c]">
                      {item.url}
                    </code>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyText(item.url, `${item.direction} URL`)
                        }
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#058c59]/30 bg-white px-3 py-2 text-xs font-semibold text-[#058c59] hover:bg-[#e9f7f0]"
                      >
                        {copiedValue === item.url ? (
                          <Check size={13} />
                        ) : (
                          <Copy size={13} />
                        )}
                        {copiedValue === item.url ? 'Copied' : 'Copy URL'}
                      </button>
                      <Link
                        to={item.openPath}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#058c59] px-3 py-2 text-xs font-semibold text-white hover:bg-[#04784c]"
                      >
                        <ExternalLink size={13} />
                        Open camera scanner
                      </Link>
                      {deviceToken && pairedDevice && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleUnpairDevice(
                              pairedDevice.access_point_id,
                              deviceToken,
                              item.direction
                            )
                          }
                          disabled={isBusy}
                          className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <Unlink size={13} />
                          {unpairingToken === deviceToken
                            ? 'Unpairing...'
                            : 'Unpair'}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {isFormOpen && availableDirectionOptions.length > 0 ? (
            <form onSubmit={handlePairSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="scanner-link-name"
                    className="mb-1 block text-xs font-medium text-[#374151]"
                  >
                    Name *
                  </label>
                  <input
                    id="scanner-link-name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                    placeholder="Main Gate Entry Camera"
                    className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="scanner-link-direction"
                    className="mb-1 block text-xs font-medium text-[#374151]"
                  >
                    Direction
                  </label>
                  <select
                    id="scanner-link-direction"
                    value={direction}
                    onChange={(event) =>
                      setDirection(event.target.value as CameraDirection)
                    }
                    className="w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
                  >
                    {availableDirectionOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="scanner-link-description"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Description
                </label>
                <textarea
                  id="scanner-link-description"
                  rows={2}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Optional description"
                  className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="submit"
                  disabled={!selectedAccessPointId || !name.trim() || isBusy}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#04784c] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Link2 size={15} />
                  {isPairing ? 'Pairing...' : 'Pair Camera'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleCheckStatus()}
                  disabled={!selectedAccessPointId || isBusy}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#d1d5db] px-3.5 py-2 text-xs font-semibold text-[#374151] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Camera size={15} />
                  {isCheckingStatus ? 'Loading...' : 'Check Status'}
                </button>
                {configuredUrls.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    disabled={isBusy}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#d1d5db] px-3.5 py-2 text-xs font-semibold text-[#374151] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => void handleCheckStatus()}
                disabled={!selectedAccessPointId || isBusy}
                className="inline-flex items-center gap-2 rounded-lg border border-[#d1d5db] px-3.5 py-2 text-xs font-semibold text-[#374151] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Camera size={15} />
                {isCheckingStatus ? 'Loading...' : 'Check Status'}
              </button>
              {missingDirections.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setDirection(missingDirections[0])
                    setIsFormOpen(true)
                    setError('')
                    setNotice('')
                  }}
                  disabled={isBusy}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#058c59]/30 bg-[#e9f7f0] px-3.5 py-2 text-xs font-semibold text-[#058c59] hover:bg-[#d7f1e4] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Link2 size={15} />
                  Add {missingDirections.join(' / ')}
                </button>
              )}
            </div>
          )}
        </div>

        {notice && (
          <p role="status" className="mt-4 text-xs font-medium text-[#055e3c]">
            {notice}
          </p>
        )}

        {pairingStatus && (
          <div className="mt-6 rounded-lg border border-[#e5e7eb] bg-[#f8fafc] p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-[#111827]">
                Camera status
              </h3>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${pairingStatus.paired
                    ? 'bg-[#e9f7f0] text-[#058c59]'
                    : 'bg-amber-50 text-amber-700'
                  }`}
              >
                {pairingStatus.paired ? 'Paired' : 'Not paired'}
              </span>
            </div>
            <p className="mt-3 text-xs text-[#4b5563]">
              Access Point #{pairingStatus.access_point_id}
            </p>
            {pairingStatus.paired && pairingStatus.device_name && (
              <p className="mt-1 text-xs text-[#4b5563]">
                Device: {pairingStatus.device_name}
              </p>
            )}
            {extractCameraBindingRows(pairingStatus).map((row, idx) => (
              <p
                key={`${row.bindingId ?? 'b'}-${row.deviceId ?? idx}`}
                className="mt-1 text-xs text-[#4b5563]"
              >
                {row.deviceId !== undefined ? `Device ID: ${row.deviceId}` : ''}
                {row.deviceId !== undefined && row.bindingId !== undefined
                  ? ' · '
                  : ''}
                {row.bindingId !== undefined
                  ? `Binding ID: ${row.bindingId}`
                  : ''}
                {row.direction ? ` · ${row.direction}` : ''}
              </p>
            ))}
            {pairingStatus.expires_at && (
              <p className="mt-1 text-xs text-[#6b7280]">
                Code expires: {new Date(pairingStatus.expires_at).toLocaleString()}
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
