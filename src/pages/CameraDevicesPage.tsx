import { useCallback, useEffect, useState } from 'react'
import { Camera, RefreshCw, Unlink } from 'lucide-react'
import CameraUnpairModal from '../components/CameraUnpairModal'
import { getApiError } from '../services/api'
import {
  extractCameraBindingRows,
  extractUnpairCandidates,
  getCameraPairingStatus,
  getStoredCameraPairing,
  type CameraBindingRow,
  type CameraPairingStatusResponse,
  type UnpairCandidate,
} from '../services/cameraPairingService'
import {
  getAccessPointsDropdown,
  type AccessPointDropdownItem,
} from '../services/techAdminService'

interface AccessPointStatusEntry {
  accessPoint: AccessPointDropdownItem
  status: CameraPairingStatusResponse | null
  error?: string
}

export default function CameraDevicesPage() {
  const [accessPoints, setAccessPoints] = useState<AccessPointDropdownItem[]>([])
  const [selectedAccessPointId, setSelectedAccessPointId] = useState('')
  const [isLoadingAccessPoints, setIsLoadingAccessPoints] = useState(true)
  const [isLoadingStatus, setIsLoadingStatus] = useState(false)
  const [isLoadingAll, setIsLoadingAll] = useState(false)
  const [entries, setEntries] = useState<AccessPointStatusEntry[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [unpairModal, setUnpairModal] = useState<{
    accessPointId: number
    candidates: UnpairCandidate[]
    deviceId?: number
    bindingId?: number
  } | null>(null)

  const fetchSingleStatus = useCallback(
    async (accessPoint: AccessPointDropdownItem) => {
      setIsLoadingStatus(true)
      setError('')

      try {
        const status = await getCameraPairingStatus(accessPoint.id)
        setEntries([{ accessPoint, status }])
      } catch (err) {
        const message = getApiError(
          err,
          `Failed to load camera status for #${accessPoint.id}.`
        )
        setEntries([{ accessPoint, status: null, error: message }])
      } finally {
        setIsLoadingStatus(false)
      }
    },
    []
  )

  const fetchAllStatuses = useCallback(
    async (items: AccessPointDropdownItem[]) => {
      if (items.length === 0) return
      setIsLoadingAll(true)
      setError('')

      const settled = await Promise.allSettled(
        items.map(async (accessPoint) => ({
          accessPoint,
          status: await getCameraPairingStatus(accessPoint.id),
        }))
      )

      const nextEntries: AccessPointStatusEntry[] = settled.map(
        (result, index) => {
          const accessPoint = items[index]
          if (result.status === 'fulfilled') {
            return result.value
          }
          return {
            accessPoint,
            status: null,
            error: getApiError(
              result.reason,
              `Failed to load status for #${accessPoint.id}.`
            ),
          }
        }
      )

      setEntries(nextEntries)
      setIsLoadingAll(false)
    },
    []
  )

  useEffect(() => {
    let active = true

    getAccessPointsDropdown()
      .then((items) => {
        if (!active) return
        setAccessPoints(items)
        if (items.length > 0) {
          setSelectedAccessPointId(String(items[0].id))
          void fetchSingleStatus(items[0])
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
  }, [fetchSingleStatus])

  const selectedAccessPoint = accessPoints.find(
    (item) => String(item.id) === selectedAccessPointId
  )

  const openUnpairDialog = (
    accessPointId: number,
    status: CameraPairingStatusResponse | null,
    row?: CameraBindingRow
  ) => {
    setError('')
    setNotice('')

    let stored = null
    try {
      const existing = getStoredCameraPairing()
      if (existing && existing.access_point_id === accessPointId) {
        stored = existing
      }
    } catch {
      stored = null
    }

    const candidates = extractUnpairCandidates(status, stored)
    setUnpairModal({
      accessPointId,
      candidates,
      deviceId: row?.deviceId ?? candidates[0]?.deviceId,
      bindingId: row?.bindingId ?? candidates[0]?.bindingId,
    })
  }

  const handleRefresh = () => {
    setNotice('')
    if (entries.length > 1) {
      void fetchAllStatuses(accessPoints)
    } else if (selectedAccessPoint) {
      void fetchSingleStatus(selectedAccessPoint)
    }
  }

  return (
    <div className="w-full space-y-6 p-6">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
          Camera Devices
        </h1>
        <p className="mt-1 text-xs text-[#6b7280]">
          Inspect paired camera devices, device IDs, binding IDs, and unpair
          active bindings per access point.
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

      {notice && (
        <p role="status" className="text-xs font-medium text-[#055e3c]">
          {notice}
        </p>
      )}

      <section className="rounded-xl border border-[#e5e7eb] bg-white p-6">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[240px] flex-1">
            <label
              htmlFor="camera-devices-access-point"
              className="mb-1 block text-xs font-medium text-[#374151]"
            >
              Access Point
            </label>
            <select
              id="camera-devices-access-point"
              value={selectedAccessPointId}
              onChange={(event) => {
                const nextId = event.target.value
                setSelectedAccessPointId(nextId)
                setNotice('')
                const match = accessPoints.find(
                  (item) => String(item.id) === nextId
                )
                if (match) {
                  void fetchSingleStatus(match)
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

          <button
            type="button"
            onClick={() =>
              selectedAccessPoint && void fetchSingleStatus(selectedAccessPoint)
            }
            disabled={!selectedAccessPoint || isLoadingStatus || isLoadingAll}
            className="inline-flex items-center gap-2 rounded-lg border border-[#d1d5db] px-3.5 py-2 text-xs font-semibold text-[#374151] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={14} />
            {isLoadingStatus ? 'Loading...' : 'Refresh Selected'}
          </button>

          <button
            type="button"
            onClick={() => void fetchAllStatuses(accessPoints)}
            disabled={
              accessPoints.length === 0 || isLoadingStatus || isLoadingAll
            }
            className="inline-flex items-center gap-2 rounded-lg bg-[#058c59] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#04784c] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Camera size={14} />
            {isLoadingAll ? 'Loading All...' : 'Load All Access Points'}
          </button>
        </div>

        <div className="mt-6 space-y-4">
          {entries.length === 0 && !isLoadingAccessPoints && !isLoadingStatus && (
            <p className="text-xs text-[#6b7280]">
              Select an access point to inspect its camera device and binding
              details.
            </p>
          )}

          {entries.map(({ accessPoint, status, error: entryError }) => {
            const rows = extractCameraBindingRows(status)

            return (
              <div
                key={accessPoint.id}
                className="rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[#111827]">
                      #{accessPoint.id} — {accessPoint.name}
                    </h2>
                    {status?.expires_at && (
                      <p className="mt-0.5 text-[11px] text-[#6b7280]">
                        Code expires:{' '}
                        {new Date(status.expires_at).toLocaleString()}
                      </p>
                    )}
                  </div>

                  {status ? (
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        status.paired
                          ? 'bg-[#e9f7f0] text-[#058c59]'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {status.paired ? 'Paired' : 'Not paired'}
                    </span>
                  ) : null}
                </div>

                {entryError ? (
                  <p role="alert" className="mt-3 text-xs text-red-600">
                    {entryError}
                  </p>
                ) : rows.length > 0 ? (
                  <div className="mt-4 overflow-x-auto rounded-lg border border-[#e5e7eb] bg-white">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#e5e7eb] bg-[#f9fafb] text-[11px] font-semibold text-[#4b5563]">
                          <th className="px-3 py-2">Device ID</th>
                          <th className="px-3 py-2">Binding ID</th>
                          <th className="px-3 py-2">Device Name</th>
                          <th className="px-3 py-2">Direction</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f1f5f9]">
                        {rows.map((row, idx) => (
                          <tr
                            key={`${accessPoint.id}-${row.bindingId ?? 'b'}-${row.deviceId ?? idx}`}
                          >
                            <td className="px-3 py-2.5 font-mono text-[#111827]">
                              {row.deviceId ?? row.deviceIdentifier ?? '—'}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[#111827]">
                              {row.bindingId ?? '—'}
                            </td>
                            <td className="px-3 py-2.5 text-[#111827]">
                              {row.deviceName || '—'}
                            </td>
                            <td className="px-3 py-2.5 text-[#374151]">
                              {row.direction || '—'}
                            </td>
                            <td className="px-3 py-2.5 text-[#374151]">
                              {row.isActive === undefined
                                ? status?.paired
                                  ? 'Active'
                                  : 'Inactive'
                                : row.isActive
                                  ? 'Active'
                                  : 'Inactive'}
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  openUnpairDialog(accessPoint.id, status, row)
                                }
                                className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                              >
                                <Unlink size={12} />
                                Unpair
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-[#6b7280]">
                      No active camera device or binding found for this access
                      point.
                    </p>
                    <button
                      type="button"
                      onClick={() => openUnpairDialog(accessPoint.id, status)}
                      className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Unlink size={12} />
                      Manual Unpair
                    </button>
                  </div>
                )}

                {status && (
                  <details className="mt-3">
                    <summary className="cursor-pointer text-[11px] font-medium text-[#4b5563] hover:text-[#111827]">
                      View full API response
                    </summary>
                    <pre className="mt-2 overflow-x-auto rounded-lg border border-[#e5e7eb] bg-white p-3 text-[11px] text-[#374151]">
                      {JSON.stringify(status, null, 2)}
                    </pre>
                  </details>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {unpairModal && (
        <CameraUnpairModal
          accessPointId={unpairModal.accessPointId}
          candidates={unpairModal.candidates}
          initialDeviceId={unpairModal.deviceId}
          initialBindingId={unpairModal.bindingId}
          onClose={() => setUnpairModal(null)}
          onUnpaired={(message) => {
            setUnpairModal(null)
            setNotice(message)
            handleRefresh()
          }}
        />
      )}
    </div>
  )
}
