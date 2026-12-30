import { useEffect, useState, type FormEvent } from 'react'
import { Camera, Copy, ExternalLink, RefreshCw, Unlink, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getApiError } from '../services/api'
import {
  buildCameraVerificationPath,
  clearStoredCameraPairing,
  getCameraPairingStatus,
  getOrCreateCameraDeviceId,
  pairCamera,
  parseCameraPairingResponse,
  regenerateCameraPairingCode,
  saveCameraPairing,
  unpairCamera,
  type CameraDirection,
  type CameraPairingStatusResponse,
  type RegenerateCameraPairingCodeResponse,
  type StoredCameraPairing,
} from '../services/cameraPairingService'
import {
  getAccessPointsDropdown,
  type AccessPointDropdownItem,
} from '../services/techAdminService'

type PairingAction = 'status' | 'regenerate' | 'unpair'

export default function CameraPairingPage() {
  const [accessPoints, setAccessPoints] = useState<AccessPointDropdownItem[]>([])
  const [selectedAccessPointId, setSelectedAccessPointId] = useState('')
  const [isLoadingAccessPoints, setIsLoadingAccessPoints] = useState(true)
  const [activeAction, setActiveAction] = useState<PairingAction | null>(null)
  const [pairingStatus, setPairingStatus] =
    useState<CameraPairingStatusResponse | null>(null)
  const [generatedCode, setGeneratedCode] =
    useState<RegenerateCameraPairingCodeResponse | null>(null)
  const [isPairDialogOpen, setIsPairDialogOpen] = useState(false)
  const [deviceName, setDeviceName] = useState('')
  const [pairingCodeInput, setPairingCodeInput] = useState('')
  const [direction, setDirection] = useState<CameraDirection>('ENTRY')
  const [pairedResult, setPairedResult] = useState<StoredCameraPairing | null>(
    null
  )
  const [isPairing, setIsPairing] = useState(false)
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

  const runAction = async (action: PairingAction) => {
    const accessPointId = Number(selectedAccessPointId)
    if (!Number.isInteger(accessPointId) || accessPointId <= 0) {
      setError('Select an access point first.')
      return
    }

    setError('')
    setNotice('')
    setPairingStatus(null)
    setGeneratedCode(null)
    setPairedResult(null)
    setActiveAction(action)

    try {
      if (action === 'status') {
        setPairingStatus(await getCameraPairingStatus(accessPointId))
      } else if (action === 'regenerate') {
        const code = await regenerateCameraPairingCode(accessPointId)
        setGeneratedCode(code)
        setPairingCodeInput(code.pairing_code)
        setDirection('ENTRY')
        const accessPoint = accessPoints.find((item) => item.id === accessPointId)
        setDeviceName(accessPoint ? `${accessPoint.name} Camera` : 'Camera')
        setIsPairDialogOpen(true)
      } else {
        await unpairCamera(accessPointId)
        clearStoredCameraPairing(accessPointId)
        setNotice('Camera unpaired. Check status to confirm.')
      }
    } catch (err) {
      setError(getApiError(err, `Camera ${action} request failed.`))
    } finally {
      setActiveAction(null)
    }
  }

  const handlePairCamera = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!generatedCode) return

    const accessPointId = Number(selectedAccessPointId)
    const deviceId = getOrCreateCameraDeviceId()
    setError('')
    setIsPairing(true)

    try {
      const response = await pairCamera({
        pairing_code: pairingCodeInput.trim(),
        direction,
        device_id: deviceId,
        device_name: deviceName.trim(),
      })
      const pairing = parseCameraPairingResponse(
        response,
        deviceName.trim(),
        direction
      )
      if (pairing.access_point_id !== accessPointId) {
        throw new Error(
          'The pairing response access point does not match the selected access point.'
        )
      }

      saveCameraPairing(pairing)
      setPairedResult(pairing)
      setPairingStatus({
        access_point_id: pairing.access_point_id,
        paired: true,
        device_name: pairing.device_name,
        expires_at: '',
      })
      setGeneratedCode(null)
      setIsPairDialogOpen(false)
      setNotice(
        'Camera paired and saved in this browser. Open or copy the verification link below to start scanning.'
      )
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

  const handleCopyCode = async () => {
    if (!generatedCode) return

    try {
      await navigator.clipboard.writeText(generatedCode.pairing_code)
      setNotice('Pairing code copied.')
    } catch {
      setError('Could not copy the pairing code. Select and copy it manually.')
    }
  }

  const handleCopyVerificationUrl = async () => {
    if (!pairedResult) return

    const fullUrl = `${window.location.origin}${buildCameraVerificationPath(pairedResult)}`
    try {
      await navigator.clipboard.writeText(fullUrl)
      setNotice('Camera verification link copied.')
    } catch {
      setError(
        'Could not copy the camera verification link. Copy it manually.'
      )
    }
  }

  const handleUnpair = () => {
    if (window.confirm('Unpair the camera from this access point?')) {
      void runAction('unpair')
    }
  }

  return (
    <div className="w-full space-y-6 p-6">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
          Camera Pairing
        </h1>
        <p className="mt-1 text-xs text-[#6b7280]">
          Generate pairing codes and manage cameras assigned to access points.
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
              Manage an Access Point Camera
            </h2>
            <p className="text-[11px] text-[#6b7280]">
              Select the physical location this camera will serve.
            </p>
          </div>
        </div>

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
            setSelectedAccessPointId(event.target.value)
            setPairingStatus(null)
            setGeneratedCode(null)
            setPairedResult(null)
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

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void runAction('status')}
            disabled={!selectedAccessPointId || activeAction !== null}
            className="inline-flex items-center gap-2 rounded-lg border border-[#d1d5db] px-3.5 py-2 text-xs font-semibold text-[#374151] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Camera size={15} />
            {activeAction === 'status' ? 'Loading...' : 'Check Status'}
          </button>
          <button
            type="button"
            onClick={() => void runAction('regenerate')}
            disabled={!selectedAccessPointId || activeAction !== null}
            className="inline-flex items-center gap-2 rounded-lg bg-[#058c59] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#04784c] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={15} />
            {activeAction === 'regenerate'
              ? 'Generating...'
              : 'Generate / Regenerate Code'}
          </button>
          <button
            type="button"
            onClick={handleUnpair}
            disabled={!selectedAccessPointId || activeAction !== null}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Unlink size={15} />
            {activeAction === 'unpair' ? 'Unpairing...' : 'Unpair Camera'}
          </button>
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
            {pairingStatus.expires_at && (
              <p className="mt-1 text-xs text-[#6b7280]">
                Code expires: {new Date(pairingStatus.expires_at).toLocaleString()}
              </p>
            )}
          </div>
        )}

        {pairedResult && (
          <div className="mt-6 rounded-lg border border-[#b9e8d2] bg-[#f2fbf6] p-4">
            <h3 className="text-sm font-semibold text-[#111827]">
              Camera verification link ready
            </h3>
            <p className="mt-1 text-xs text-[#4b5563]">
              Direction: <span className="font-semibold">{pairedResult.direction}</span> · Device:{' '}
              <span className="font-semibold">{pairedResult.device_name}</span>
            </p>
            <code className="mt-3 block break-all rounded-md bg-white px-3 py-2 text-[11px] text-[#055e3c]">
              {`${window.location.origin}${buildCameraVerificationPath(pairedResult)}`}
            </code>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleCopyVerificationUrl()}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#058c59]/30 bg-white px-3 py-2 text-xs font-semibold text-[#058c59] hover:bg-[#e9f7f0]"
              >
                <Copy size={13} />
                Copy verification link
              </button>
              <Link
                to={buildCameraVerificationPath(pairedResult)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#058c59] px-3 py-2 text-xs font-semibold text-white hover:bg-[#04784c]"
              >
                <ExternalLink size={13} />
                Open camera scanner
              </Link>
            </div>
          </div>
        )}

        {generatedCode && (
          <div className="mt-6 rounded-lg border border-[#b9e8d2] bg-[#f2fbf6] p-4">
            <h3 className="text-sm font-semibold text-[#111827]">
              Pairing code ready
            </h3>
            <p className="mt-1 text-xs text-[#4b5563]">
              Pair this browser as the camera for the selected access point.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <code className="break-all rounded-md bg-white px-3 py-2 text-sm font-semibold text-[#055e3c]">
                {generatedCode.pairing_code}
              </code>
              <button
                type="button"
                onClick={() => void handleCopyCode()}
                className="rounded-md border border-[#058c59]/30 px-3 py-2 text-xs font-semibold text-[#058c59] hover:bg-white"
              >
                Copy code
              </button>
              <button
                type="button"
                onClick={() => setIsPairDialogOpen(true)}
                className="rounded-md bg-[#058c59] px-3 py-2 text-xs font-semibold text-white hover:bg-[#04784c]"
              >
                Pair camera
              </button>
            </div>
            {generatedCode.qr_payload && (
              <p className="mt-3 break-all text-[11px] text-[#6b7280]">
                QR payload: {generatedCode.qr_payload}
              </p>
            )}
            {generatedCode.expires_at && (
              <p className="mt-2 text-[11px] text-[#6b7280]">
                Expires: {new Date(generatedCode.expires_at).toLocaleString()}
              </p>
            )}
          </div>
        )}
      </section>

      {isPairDialogOpen && generatedCode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isPairing) {
              setIsPairDialogOpen(false)
            }
          }}
        >
          <form
            onSubmit={handlePairCamera}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pair-camera-title"
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="pair-camera-title"
                  className="text-lg font-bold text-[#111827]"
                >
                  Pair Camera
                </h2>
                <p className="mt-1 text-xs text-[#6b7280]">
                  This browser will be registered as the camera device.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPairDialogOpen(false)}
                disabled={isPairing}
                aria-label="Close pairing dialog"
                className="rounded-md p-1 text-[#6b7280] hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <label
              htmlFor="pair-camera-code"
              className="mb-1 mt-5 block text-xs font-medium text-[#374151]"
            >
              Pairing Code
            </label>
            <input
              id="pair-camera-code"
              value={pairingCodeInput}
              onChange={(event) => setPairingCodeInput(event.target.value)}
              required
              autoComplete="off"
              className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
              placeholder="DP-..."
            />

            <label
              htmlFor="pair-camera-direction"
              className="mb-1 mt-4 block text-xs font-medium text-[#374151]"
            >
              Direction
            </label>
            <select
              id="pair-camera-direction"
              value={direction}
              onChange={(event) =>
                setDirection(event.target.value as 'ENTRY' | 'EXIT')
              }
              className="w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
            >
              <option value="ENTRY">ENTRY</option>
              <option value="EXIT">EXIT</option>
            </select>

            <label
              htmlFor="pair-camera-device-name"
              className="mb-1 mt-5 block text-xs font-medium text-[#374151]"
            >
              Camera Name
            </label>
            <input
              id="pair-camera-device-name"
              value={deviceName}
              onChange={(event) => setDeviceName(event.target.value)}
              required
              autoComplete="off"
              className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
              placeholder="Main Gate Camera"
            />

            <p className="mt-3 text-[11px] text-[#6b7280]">
              The camera token is kept only for this browser session. Pair from
              the device that will run the camera scan.
            </p>
            {error && (
              <p role="alert" className="mt-3 text-xs text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={
                isPairing ||
                !pairingCodeInput.trim() ||
                !deviceName.trim()
              }
              className="mt-5 w-full rounded-lg bg-[#058c59] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#04784c] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPairing ? 'Pairing...' : 'Confirm Pairing'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
