import { useEffect, useState, type FormEvent } from 'react'
import { Camera, Copy, ExternalLink, Link2, Unlink } from 'lucide-react'
import { Link } from 'react-router-dom'
import CameraUnpairModal from '../components/CameraUnpairModal'
import { getApiError } from '../services/api'
import {
  createCameraScannerLink,
  extractCameraBindingRows,
  extractUnpairCandidates,
  getCameraPairingStatus,
  getStoredCameraPairing,
  parseScannerLinkResponse,
  saveCameraPairing,
  type CameraDirection,
  type CameraPairingStatusResponse,
  type CreatedScannerLinkResult,
  type ScannerPointType,
  type StoredCameraPairing,
  type UnpairCandidate,
} from '../services/cameraPairingService'
import {
  getAccessPointsDropdown,
  type AccessPointDropdownItem,
} from '../services/techAdminService'

const POINT_TYPE_OPTIONS: Array<{ value: ScannerPointType; label: string }> = [
  { value: 'other', label: 'Other' },
  { value: 'main_entry', label: 'Main Entry' },
  { value: 'main_exit', label: 'Main Exit' },
  { value: 'stairs_gate', label: 'Stairs Gate' },
  { value: 'floor_gate', label: 'Floor Gate' },
  { value: 'department_gate', label: 'Department Gate' },
]

export default function CameraPairingPage() {
  const [accessPoints, setAccessPoints] = useState<AccessPointDropdownItem[]>([])
  const [selectedAccessPointId, setSelectedAccessPointId] = useState('')
  const [isLoadingAccessPoints, setIsLoadingAccessPoints] = useState(true)
  const [isCheckingStatus, setIsCheckingStatus] = useState(false)
  const [isOpeningUnpair, setIsOpeningUnpair] = useState(false)
  const [pairingStatus, setPairingStatus] =
    useState<CameraPairingStatusResponse | null>(null)

  const [name, setName] = useState('')
  const [direction, setDirection] = useState<CameraDirection>('ENTRY')
  const [pointType, setPointType] = useState<string>('other')
  const [description, setDescription] = useState('')
  const [isPairing, setIsPairing] = useState(false)
  const [createdLink, setCreatedLink] =
    useState<CreatedScannerLinkResult | null>(null)

  const [isUnpairDialogOpen, setIsUnpairDialogOpen] = useState(false)
  const [unpairCandidates, setUnpairCandidates] = useState<UnpairCandidate[]>(
    []
  )
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true

    getAccessPointsDropdown()
      .then((items) => {
        if (!active) return
        setAccessPoints(items)
        if (items.length > 0) {
          setSelectedAccessPointId(String(items[0].id))
          setName(items[0].name)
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
      setPairingStatus(await getCameraPairingStatus(accessPointId))
    } catch (err) {
      setError(getApiError(err, 'Camera status request failed.'))
    } finally {
      setIsCheckingStatus(false)
    }
  }

  const handleOpenUnpair = async () => {
    const accessPointId = Number(selectedAccessPointId)
    if (!Number.isInteger(accessPointId) || accessPointId <= 0) {
      setError('Select an access point first.')
      return
    }

    setError('')
    setNotice('')
    setIsOpeningUnpair(true)

    let statusResponse: CameraPairingStatusResponse | null
    try {
      statusResponse = await getCameraPairingStatus(accessPointId)
      setPairingStatus(statusResponse)
    } catch {
      statusResponse = null
    } finally {
      setIsOpeningUnpair(false)
    }

    let stored: StoredCameraPairing | null = null
    try {
      const existing = getStoredCameraPairing()
      if (existing && existing.access_point_id === accessPointId) {
        stored = existing
      }
    } catch {
      stored = null
    }

    setUnpairCandidates(extractUnpairCandidates(statusResponse, stored))
    setIsUnpairDialogOpen(true)
  }

  const handlePairSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!selectedAccessPointId) {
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
    setCreatedLink(null)
    setIsPairing(true)

    try {
      const response = await createCameraScannerLink({
        name: trimmedName,
        direction,
        point_type: pointType.trim() || 'other',
        description: description.trim(),
      })

      const parsed = parseScannerLinkResponse(
        response,
        trimmedName,
        direction,
        Number(selectedAccessPointId)
      )

      if (parsed.pairing) {
        saveCameraPairing(parsed.pairing)
      }

      setCreatedLink(parsed)
      setNotice('Camera paired and scanner URL generated.')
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

  const handleCopyUrl = async () => {
    if (!createdLink) return

    try {
      await navigator.clipboard.writeText(createdLink.generatedUrl)
      setNotice('Scanner URL copied.')
    } catch {
      setError('Could not copy the URL. Select and copy it manually.')
    }
  }

  const isBusy = isCheckingStatus || isOpeningUnpair || isPairing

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
              Pair an Access Point Camera
            </h2>
            <p className="text-[11px] text-[#6b7280]">
              Select the physical access point and configure the scanner link.
            </p>
          </div>
        </div>

        <form onSubmit={handlePairSubmit} className="space-y-4">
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
                setCreatedLink(null)
                setError('')
                setNotice('')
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
                placeholder="Main Gate"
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
                <option value="ENTRY">ENTRY</option>
                <option value="EXIT">EXIT</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="scanner-link-point-type"
              className="mb-1 block text-xs font-medium text-[#374151]"
            >
              Point Type
            </label>
            <select
              id="scanner-link-point-type"
              value={pointType}
              onChange={(event) => setPointType(event.target.value)}
              className="w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
            >
              {POINT_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label} ({option.value})
                </option>
              ))}
            </select>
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
            <button
              type="button"
              onClick={() => void handleOpenUnpair()}
              disabled={!selectedAccessPointId || isBusy}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Unlink size={15} />
              {isOpeningUnpair ? 'Loading...' : 'Unpair Camera'}
            </button>
          </div>
        </form>

        {notice && (
          <p role="status" className="mt-4 text-xs font-medium text-[#055e3c]">
            {notice}
          </p>
        )}

        {createdLink && (
          <div className="mt-6 rounded-lg border border-[#b9e8d2] bg-[#f2fbf6] p-4">
            <h3 className="text-sm font-semibold text-[#111827]">
              Scanner URL generated
            </h3>
            <p className="mt-1 text-xs text-[#4b5563]">
              Use this link on the camera device to open the scanner.
            </p>
            <code className="mt-3 block break-all rounded-md bg-white px-3 py-2 text-[11px] text-[#055e3c]">
              {createdLink.generatedUrl}
            </code>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#058c59]/30 bg-white px-3 py-2 text-xs font-semibold text-[#058c59] hover:bg-[#e9f7f0]"
              >
                <Copy size={13} />
                Copy URL
              </button>
              {createdLink.openPath ? (
                <Link
                  to={createdLink.openPath}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#058c59] px-3 py-2 text-xs font-semibold text-white hover:bg-[#04784c]"
                >
                  <ExternalLink size={13} />
                  Open camera scanner
                </Link>
              ) : (
                <a
                  href={createdLink.generatedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#058c59] px-3 py-2 text-xs font-semibold text-white hover:bg-[#04784c]"
                >
                  <ExternalLink size={13} />
                  Open scanner URL
                </a>
              )}
            </div>
          </div>
        )}

        {pairingStatus && (
          <div className="mt-6 rounded-lg border border-[#e5e7eb] bg-[#f8fafc] p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-[#111827]">
                Camera status
              </h3>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  pairingStatus.paired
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

      {isUnpairDialogOpen && (
        <CameraUnpairModal
          accessPointId={Number(selectedAccessPointId)}
          candidates={unpairCandidates}
          onClose={() => setIsUnpairDialogOpen(false)}
          onUnpaired={() => {
            setCreatedLink(null)
            setPairingStatus(null)
            setIsUnpairDialogOpen(false)
            setNotice('Camera unpaired. Check status to confirm.')
          }}
        />
      )}
    </div>
  )
}
