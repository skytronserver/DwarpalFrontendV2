import { useCallback, useEffect, useState } from 'react'
import { Camera, Check, Copy, ExternalLink, Lock, LockOpen, RefreshCw, Unlink } from 'lucide-react'
import {
  Badge,
  Notice,
  PageHeader,
  Tabs,
  dangerButton,
  formatDateTime,
  inputClass,
  plainButton,
  primaryButton,
} from '../components/ui'
import { DoorOpenings } from '../components/DoorOpenings'
import { getApiError } from '../services/api'
import {
  getAccessPoints,
  getDoorUnlocks,
  unlockDoor,
  untagDevice,
  type AccessPoint,
  type DevicePosition,
  type TaggedDevice,
} from '../services/accessPointService'
import {
  buildScannerPathFromUniqueId,
  buildScannerUrlFromUniqueId,
  createCameraScannerLink,
} from '../services/cameraPairingService'
import CameraDevicesPage from './CameraDevicesPage'

/** A problem at the door itself, already written for the reader. */
class DoorError extends Error {}

type TabKey = 'devices' | 'openings' | 'history'

const POSITIONS: { position: DevicePosition; key: keyof AccessPoint['devices']; label: string }[] = [
  { position: 'ENTRY', key: 'entry_camera', label: 'Entry camera' },
  { position: 'EXIT', key: 'exit_camera', label: 'Exit camera' },
  { position: 'DEVICE', key: 'lock_device', label: 'Lock device' },
]

export default function CameraPairingPage({ initialTab = 'devices' }: { initialTab?: TabKey }) {
  const [tab, setTab] = useState<TabKey>(initialTab)
  const [points, setPoints] = useState<AccessPoint[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [copied, setCopied] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    try {
      setPoints(await getAccessPoints())
    } catch (err) {
      setError(getApiError(err, 'Failed to load access points.'))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
    // Shows "Paired" soon after the camera device opens its link.
    const timer = window.setInterval(() => void load(), 15000)
    return () => window.clearInterval(timer)
  }, [load])

  const run = async (key: string, task: () => Promise<string>, fallback: string) => {
    setBusy(key)
    setError('')
    setMessage('')
    try {
      setMessage(await task())
      await load()
    } catch (err) {
      setError(err instanceof DoorError ? err.message : getApiError(err, fallback))
    } finally {
      setBusy('')
    }
  }

  const tagCamera = (point: AccessPoint, position: DevicePosition, label: string) =>
    run(
      `${point.id}-${position}`,
      async () => {
        await createCameraScannerLink(point.id, {
          name: `${point.name} ${label}`.slice(0, 150),
          direction: position,
          description: '',
        })
        if (position === 'DEVICE') {
          return `Device ID created for "${point.name}". Enter it on the lock device.`
        }
        return `Link created. Open it on the ${label.toLowerCase()} of "${point.name}" to pair it.`
      },
      'Failed to add the device.'
    )

  const untag = (point: AccessPoint, position: DevicePosition, label: string) => {
    if (
      !window.confirm(
        `Untag the ${label.toLowerCase()} of "${point.name}"? It stops working here until a device is paired again.`
      )
    ) {
      return
    }
    void run(
      `${point.id}-${position}`,
      async () => {
        await untagDevice(point.id, position)
        return `${label} of "${point.name}" untagged.`
      },
      'Failed to untag the device.'
    )
  }

  const openDoor = (point: AccessPoint) => {
    if (!window.confirm(`Open "${point.name}" for 5 seconds?`)) return
    void run(
      `${point.id}-unlock`,
      async () => {
        let unlock = await unlockDoor(point.id)
        // The lock normally confirms within a second.
        for (let i = 0; i < 12 && ['waiting', 'sent'].includes(unlock.status); i += 1) {
          await new Promise((resolve) => window.setTimeout(resolve, 1000))
          unlock = (await getDoorUnlocks(unlock.id))[0] ?? unlock
        }
        if (unlock.status === 'opened') return `"${point.name}" is open for 5 seconds.`
        throw new DoorError(
          unlock.status === 'not_delivered'
            ? 'The lock could not be reached.'
            : 'The lock did not confirm. Check that it has the latest firmware.'
        )
      },
      'Failed to open the door.'
    )
  }

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(value)
      window.setTimeout(() => setCopied(''), 2000)
    } catch {
      setError('Could not copy. Select the text and copy it yourself.')
    }
  }

  const renderDevice = (
    point: AccessPoint,
    position: DevicePosition,
    label: string,
    device: TaggedDevice | null
  ) => {
    const isBusy = busy === `${point.id}-${position}`
    const isLock = position === 'DEVICE'
    const url = device?.unique_id && !isLock ? buildScannerUrlFromUniqueId(device.unique_id) : ''
    const lockId = isLock && device && !device.paired ? (device.unique_id ?? '') : ''

    return (
      <div key={position} className="flex flex-col gap-3 rounded-lg border border-[#e5e7eb] bg-[#f9fafb] p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-xs font-bold text-[#111827]">
            {isLock ? <Lock size={14} /> : <Camera size={14} />} {label}
          </h3>
          <Badge tone={device?.paired ? 'green' : device ? 'amber' : 'gray'}>
            {device?.paired ? 'Paired' : device ? 'Waiting for device' : 'Not tagged'}
          </Badge>
        </div>

        {device?.paired && (
          <p className="text-[11px] text-[#6b7280]">
            {device.name && <>{device.name}<br /></>}
            Paired {formatDateTime(device.paired_at)}
            {device.last_seen_at && (
              <>
                <br />
                Last seen {formatDateTime(device.last_seen_at)}
              </>
            )}
          </p>
        )}

        {url && (
          <>
            <code className="block break-all rounded-md bg-white px-2.5 py-2 text-[11px] text-[#055e3c]">
              {url}
            </code>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void copy(url)} className={plainButton}>
                {copied === url ? <Check size={13} /> : <Copy size={13} />}
                {copied === url ? 'Copied' : 'Copy link'}
              </button>
              <a
                href={buildScannerPathFromUniqueId(device?.unique_id ?? '')}
                target="_blank"
                rel="noreferrer"
                className={plainButton}
              >
                <ExternalLink size={13} /> Open scanner
              </a>
            </div>
          </>
        )}

        {isLock && device?.paired && (
          <div className="space-y-2">
            <Badge tone={device.online ? 'green' : 'gray'}>
              {device.online ? 'Connected' : 'Not connected'}
            </Badge>
            {!device.online && (
              <p className="text-[11px] text-[#6b7280]">
                The door stays open while the lock is not connected.
              </p>
            )}
            <button
              type="button"
              disabled={!device.online || busy === `${point.id}-unlock`}
              onClick={() => openDoor(point)}
              className={primaryButton}
            >
              <LockOpen size={13} />{' '}
              {busy === `${point.id}-unlock` ? 'Opening...' : 'Open door (5 seconds)'}
            </button>
          </div>
        )}

        {lockId && (
          <>
            <code className="block break-all rounded-md bg-white px-2.5 py-2 text-[11px] font-bold text-[#055e3c]">
              {lockId}
            </code>
            <div>
              <button type="button" onClick={() => void copy(lockId)} className={plainButton}>
                {copied === lockId ? <Check size={13} /> : <Copy size={13} />}
                {copied === lockId ? 'Copied' : 'Copy device ID'}
              </button>
            </div>
            <ol className="list-decimal space-y-0.5 pl-4 text-[11px] text-[#6b7280]">
              <li>Switch on the lock device and join its Wi-Fi, named Dwarpal-XXXX.</li>
              <li>Open http://192.168.47.1 on the same phone or laptop.</li>
              <li>Choose the building Wi-Fi and enter this as the Device unique ID.</li>
              <li>Keep the server address and port that are already filled in.</li>
            </ol>
          </>
        )}

        <div className="mt-auto">
          {device ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => untag(point, position, label)}
              className={dangerButton}
            >
              <Unlink size={13} /> {isBusy ? 'Untagging...' : 'Untag'}
            </button>
          ) : (
            <button
              type="button"
              disabled={isBusy || !point.is_active}
              onClick={() => void tagCamera(point, position, label)}
              className={primaryButton}
            >
              {isLock ? <Lock size={13} /> : <Camera size={13} />}{' '}
              {isBusy ? 'Adding...' : isLock ? 'Add lock device' : 'Add camera'}
            </button>
          )}
        </div>
      </div>
    )
  }

  const visible = selectedId ? points.filter((item) => String(item.id) === selectedId) : points

  return (
    <div className="w-full space-y-6 p-6">
      <PageHeader
        title="Camera Pairing"
        subtitle="Each access point can have an entry camera, an exit camera and one lock device"
      >
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { key: 'devices', label: 'Tagged Devices' },
            { key: 'openings', label: 'Door Openings' },
            { key: 'history', label: 'Pairing History' },
          ]}
        />
      </PageHeader>

      {tab === 'openings' ? (
        <DoorOpenings />
      ) : tab === 'history' ? (
        <CameraDevicesPage embedded />
      ) : (
        <>
          <Notice error={error} message={message} />

          <div className="flex flex-wrap items-end gap-3">
            <label className="w-full max-w-xs text-xs font-medium text-[#374151]">
              Access point
              <select
                value={selectedId}
                onChange={(event) => setSelectedId(event.target.value)}
                className={`mt-1 ${inputClass}`}
              >
                <option value="">All access points</option>
                {points.map((point) => (
                  <option key={point.id} value={point.id}>
                    {point.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" onClick={() => void load()} className={plainButton}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {isLoading ? (
            <p className="text-xs text-[#6b7280]">Loading devices...</p>
          ) : visible.length === 0 ? (
            <div className="rounded-xl border border-[#e5e7eb] bg-white p-8 text-center text-xs text-[#6b7280]">
              Create an access point first.
            </div>
          ) : (
            visible.map((point) => (
              <section
                key={point.id}
                className="space-y-4 rounded-xl border border-[#e5e7eb] bg-white p-5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-[#111827]">{point.name}</h2>
                  {!point.is_active && <Badge>Inactive</Badge>}
                </div>
                {point.older_camera_paired && (
                  <p className="text-xs text-amber-700">
                    A camera paired with the older method is still connected here. Remove it before
                    adding a new camera.
                  </p>
                )}
                <div className="grid gap-3 md:grid-cols-3">
                  {POSITIONS.map(({ position, key, label }) =>
                    renderDevice(point, position, label, point.devices[key])
                  )}
                </div>
              </section>
            ))
          )}
        </>
      )}
    </div>
  )
}
