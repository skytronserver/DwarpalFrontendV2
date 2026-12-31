import { useCallback, useEffect, useState } from 'react'
import { Camera, RefreshCw, Unlink } from 'lucide-react'
import { getApiError } from '../services/api'
import {
  getCameraDeviceHistory,
  type DeviceHistoryItem,
  type DeviceHistoryResponse,
} from '../services/cameraPairingService'
import { untagDevice, type DevicePosition } from '../services/accessPointService'
import {
  getAccessPointsDropdown,
  type AccessPointDropdownItem,
} from '../services/techAdminService'

type DeviceHistoryFilter = 'all' | 'paired' | 'unpaired'

const FILTER_TABS: Array<{ key: DeviceHistoryFilter; label: string }> = [
  { key: 'all', label: 'All devices' },
  { key: 'paired', label: 'Paired devices' },
  { key: 'unpaired', label: 'Unpaired devices' },
]

function getDirectionBadgeClasses(direction: string): string {
  const normalized = direction.trim().toUpperCase()
  if (normalized === 'EXIT') {
    return 'border-amber-200 bg-amber-50 text-amber-700'
  }
  if (normalized === 'DEVICE') {
    return 'border-sky-200 bg-sky-50 text-sky-700'
  }
  return 'border-[#b9e8d2] bg-[#e9f7f0] text-[#058c59]'
}

function getStatusBadgeClasses(status: string): string {
  return status.trim().toUpperCase() === 'PAIRED'
    ? 'bg-[#e9f7f0] text-[#058c59]'
    : 'bg-slate-100 text-[#4b5563]'
}

function getRowKey(device: DeviceHistoryItem): string {
  return `${device.access_point_id}-${device.direction}`
}

export default function CameraDevicesPage({ embedded = false }: { embedded?: boolean }) {
  const [accessPoints, setAccessPoints] = useState<AccessPointDropdownItem[]>([])
  const [selectedAccessPointId, setSelectedAccessPointId] = useState('')
  const [scope, setScope] = useState<'single' | 'all'>('single')
  const [filter, setFilter] = useState<DeviceHistoryFilter>('all')
  const [isLoadingAccessPoints, setIsLoadingAccessPoints] = useState(true)
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)
  const [unpairingToken, setUnpairingToken] = useState<string | null>(null)
  const [history, setHistory] = useState<DeviceHistoryResponse>({
    paired_devices: [],
    unpaired_devices: [],
  })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadHistory = useCallback(async (accessPointId?: number) => {
    setIsLoadingHistory(true)
    setError('')
    try {
      const response = await getCameraDeviceHistory(accessPointId)
      setHistory(response)
      setScope(accessPointId === undefined ? 'all' : 'single')
    } catch (err) {
      setError(getApiError(err, 'Failed to load device history.'))
    } finally {
      setIsLoadingHistory(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    getAccessPointsDropdown()
      .then(async (items) => {
        if (!active) return
        setAccessPoints(items)
        if (items.length > 0) {
          const first = items[0]
          setSelectedAccessPointId(String(first.id))
          setIsLoadingHistory(true)
          try {
            const response = await getCameraDeviceHistory(first.id)
            if (!active) return
            setHistory(response)
            setScope('single')
          } catch (err) {
            if (active) {
              setError(getApiError(err, 'Failed to load device history.'))
            }
          } finally {
            if (active) setIsLoadingHistory(false)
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

  const selectedAccessPoint = accessPoints.find(
    (item) => String(item.id) === selectedAccessPointId
  )

  const handleUnpair = async (device: DeviceHistoryItem) => {
    if (!window.confirm(`Untag ${device.name || 'this device'}? It stops working until it is paired again.`)) {
      return
    }

    setError('')
    setNotice('')
    setUnpairingToken(getRowKey(device))

    try {
      await untagDevice(
        device.access_point_id,
        device.direction.trim().toUpperCase() as DevicePosition
      )
      setNotice('Device untagged.')
      await loadHistory(scope === 'all' ? undefined : selectedAccessPoint?.id)
    } catch (err) {
      setError(getApiError(err, 'Failed to unpair device.'))
      if (scope === 'all' || selectedAccessPoint) {
        void loadHistory(
          scope === 'all' ? undefined : selectedAccessPoint?.id
        )
      }
    } finally {
      setUnpairingToken(null)
    }
  }

  const allDevices = [...history.paired_devices, ...history.unpaired_devices]
  const visibleDevices =
    filter === 'paired'
      ? history.paired_devices
      : filter === 'unpaired'
        ? history.unpaired_devices
        : allDevices

  const getTabCount = (key: DeviceHistoryFilter): number => {
    if (key === 'paired') return history.paired_devices.length
    if (key === 'unpaired') return history.unpaired_devices.length
    return allDevices.length
  }

  const isBusy = isLoadingHistory || unpairingToken !== null

  return (
    <div className={embedded ? 'w-full space-y-5' : 'w-full space-y-6 p-6'}>
      <div className={embedded ? 'hidden' : ''}>
        <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
          Camera Devices
        </h1>
        <p className="mt-1 text-xs text-[#6b7280]">
          Inspect paired and unpaired camera devices and unpair active
          connections.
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
                  void loadHistory(match.id)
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
              selectedAccessPoint && void loadHistory(selectedAccessPoint.id)
            }
            disabled={!selectedAccessPoint || isBusy}
            className="inline-flex items-center gap-2 rounded-lg border border-[#d1d5db] px-3.5 py-2 text-xs font-semibold text-[#374151] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={14} />
            {isLoadingHistory && scope === 'single'
              ? 'Loading...'
              : 'Refresh Selected'}
          </button>

          <button
            type="button"
            onClick={() => void loadHistory(undefined)}
            disabled={isBusy}
            className="inline-flex items-center gap-2 rounded-lg bg-[#058c59] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#04784c] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Camera size={14} />
            {isLoadingHistory && scope === 'all'
              ? 'Loading All...'
              : 'Load All Access Points'}
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#f1f5f9] pb-4">
          <div className="flex flex-wrap gap-2">
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#058c59] text-white'
                      : 'border border-[#e5e7eb] bg-[#f9fafb] text-[#374151] hover:bg-slate-100'
                  }`}
                >
                  {tab.label} ({getTabCount(tab.key)})
                </button>
              )
            })}
          </div>
          <p className="text-[11px] text-[#6b7280]">
            {scope === 'all'
              ? 'Showing all access points'
              : selectedAccessPoint
                ? `Showing #${selectedAccessPoint.id} — ${selectedAccessPoint.name}`
                : 'Select an access point'}
          </p>
        </div>

        <div className="mt-4">
          {isLoadingHistory ? (
            <p className="text-xs text-[#6b7280]">Loading device history...</p>
          ) : visibleDevices.length === 0 ? (
            <p className="text-xs text-[#6b7280]">
              No devices found for this filter.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#e5e7eb] bg-white">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e5e7eb] bg-[#f9fafb] text-[11px] font-semibold text-[#4b5563]">
                    <th className="px-3 py-2.5">Access Point</th>
                    <th className="px-3 py-2.5">Device Name</th>
                    <th className="px-3 py-2.5">Direction</th>
                    <th className="px-3 py-2.5">Connection ID</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Paired / Unpaired At</th>
                    <th className="px-3 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1f5f9]">
                  {visibleDevices.map((device, idx) => {
                    const isPaired = device.status.trim().toUpperCase() === 'PAIRED'

                    return (
                      <tr
                        key={`${device.access_point_id}-${device.device_token ?? device.unique_id ?? idx}-${device.status}-${idx}`}
                      >
                        <td className="px-3 py-2.5 font-medium text-[#111827]">
                          #{device.access_point_id} — {device.access_point_name}
                        </td>
                        <td className="px-3 py-2.5 text-[#111827]">
                          <div>{device.name || '—'}</div>
                          {device.description ? (
                            <div className="text-[11px] text-[#6b7280]">
                              {device.description}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getDirectionBadgeClasses(
                              device.direction
                            )}`}
                          >
                            {device.direction || '—'}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-[#374151]">
                          {device.hardware_or_browser_id || '—'}
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${getStatusBadgeClasses(
                              device.status
                            )}`}
                          >
                            {device.status}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-[11px] text-[#4b5563]">
                          {device.paired_at && (
                            <div>
                              Paired:{' '}
                              {new Date(device.paired_at).toLocaleString()}
                            </div>
                          )}
                          {device.unpaired_at && (
                            <div className="text-[#6b7280]">
                              Unpaired:{' '}
                              {new Date(device.unpaired_at).toLocaleString()}
                            </div>
                          )}
                          {!device.paired_at && !device.unpaired_at && '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {isPaired ? (
                            <button
                              type="button"
                              onClick={() => void handleUnpair(device)}
                              disabled={isBusy}
                              className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <Unlink size={12} />
                              {unpairingToken === getRowKey(device)
                                ? 'Untagging...'
                                : 'Untag'}
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#9ca3af]">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
