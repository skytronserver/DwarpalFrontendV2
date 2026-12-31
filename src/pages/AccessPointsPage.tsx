import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Plus, RefreshCw } from 'lucide-react'
import { ReviewActions } from '../components/ReviewActions'
import {
  Badge,
  Modal,
  Notice,
  PageHeader,
  StatusBadge,
  Tabs,
  formatDateTime,
  inputClass,
  plainButton,
  primaryButton,
  smallButton,
} from '../components/ui'
import { getApiError, getStoredRole } from '../services/api'
import {
  changeAccessPoint,
  getAccessPointHistory,
  getAccessPoints,
  reviewAccessPointChange,
  type AccessPoint,
  type AccessPointChange,
  type AccessPointChangeRequest,
} from '../services/accessPointService'
import { createAccessPoint } from '../services/techAdminService'

type TabKey = 'points' | 'approvals' | 'history'

const FIELD_LABELS: Record<string, string> = {
  name: 'Name',
  description: 'Description',
  point_type: 'Type',
  is_active: 'Active',
  deleted: 'Deleted',
}

function show(value: unknown): string {
  if (value === true) return 'Yes'
  if (value === false) return 'No'
  return value === null || value === undefined || value === '' ? '-' : String(value).replaceAll('_', ' ')
}

function ChangeDetails({ change }: { change: AccessPointChange }) {
  const keys = Object.keys(change.after ?? {}).filter(
    (key) => show(change.before?.[key]) !== show(change.after[key])
  )
  if (keys.length === 0) return null
  return (
    <ul className="space-y-0.5 text-xs text-[#374151]">
      {keys.map((key) => (
        <li key={key}>
          <b>{FIELD_LABELS[key] ?? key}:</b>{' '}
          {change.action !== 'create' && (
            <>
              <span className="text-[#6b7280] line-through">{show(change.before?.[key])}</span>{' → '}
            </>
          )}
          {show(change.after[key])}
        </li>
      ))}
    </ul>
  )
}

export default function AccessPointsPage({ initialTab = 'points' }: { initialTab?: TabKey }) {
  const isAdmin = getStoredRole() === 'admin'
  const [tab, setTab] = useState<TabKey>(initialTab)
  const [points, setPoints] = useState<AccessPoint[]>([])
  const [history, setHistory] = useState<AccessPointChange[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isCreating, setIsCreating] = useState(false)

  const [editing, setEditing] = useState<AccessPoint | null>(null)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')

  const load = useCallback(async () => {
    try {
      const [pointList, changes] = await Promise.all([getAccessPoints(), getAccessPointHistory()])
      setPoints(pointList)
      setHistory(changes)
    } catch (err) {
      setError(getApiError(err, 'Failed to load access points.'))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const pending = history.filter((item) => item.status.toLowerCase() === 'pending')

  const create = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setMessage('')
    setIsCreating(true)
    try {
      await createAccessPoint({
        name: name.trim(),
        ...(description.trim() ? { description: description.trim() } : {}),
      })
      setMessage(`Access point "${name.trim()}" sent to Admin for approval.`)
      setName('')
      setDescription('')
      await load()
    } catch (err) {
      setError(getApiError(err, 'Failed to create access point.'))
    } finally {
      setIsCreating(false)
    }
  }

  const change = async (point: AccessPoint, payload: AccessPointChangeRequest) => {
    setError('')
    setMessage('')
    setBusyId(point.id)
    try {
      const result = await changeAccessPoint(point.id, payload)
      setMessage(result.message)
      setEditing(null)
      await load()
    } catch (err) {
      setError(getApiError(err, 'Failed to change the access point.'))
      setEditing(null)
    } finally {
      setBusyId(null)
    }
  }

  const review = async (item: AccessPointChange, action: 'approve' | 'reject', reason = '') => {
    setError('')
    setMessage('')
    try {
      await reviewAccessPointChange(item.id, action, reason)
      setMessage(
        `${item.action_label} of "${item.access_point_name}" ${action === 'approve' ? 'approved' : 'rejected'}.`
      )
    } catch (err) {
      setError(getApiError(err, `Failed to ${action} the request.`))
    }
    await load()
  }

  const removePoint = (point: AccessPoint) => {
    if (window.confirm(`Delete "${point.name}"? Its history is kept.`)) {
      void change(point, { action: 'delete' })
    }
  }

  return (
    <div className="w-full space-y-6 p-6">
      <PageHeader
        title="Access Points"
        subtitle={
          isAdmin
            ? 'All gates and doors of your organization. Your own changes apply at once.'
            : 'Gates and doors of your organization. New points and edits need Admin approval.'
        }
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => void load()} className={plainButton}>
            <RefreshCw size={14} /> Refresh
          </button>
          <Tabs
            active={tab}
            onChange={setTab}
            tabs={[
              { key: 'points', label: `Access Points (${points.length})` },
              {
                key: 'approvals',
                label: `${isAdmin ? 'Pending Approvals' : 'Waiting for Admin'} (${pending.length})`,
              },
              { key: 'history', label: 'History' },
            ]}
          />
        </div>
      </PageHeader>

      <Notice error={error} message={message} />

      {tab === 'points' && !isAdmin && (
        <form
          onSubmit={(event) => void create(event)}
          className="grid max-w-4xl gap-3 rounded-xl border border-[#e5e7eb] bg-white p-5 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end"
        >
          <label className="text-xs font-medium text-[#374151]">
            New access point name *
            <input
              required
              maxLength={150}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Second Floor Gate"
              className={`mt-1 ${inputClass}`}
            />
          </label>
          <label className="text-xs font-medium text-[#374151]">
            Description
            <input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Optional"
              className={`mt-1 ${inputClass}`}
            />
          </label>
          <button type="submit" disabled={isCreating || !name.trim()} className={primaryButton}>
            <Plus size={14} /> {isCreating ? 'Sending...' : 'Send for Approval'}
          </button>
        </form>
      )}

      {isLoading ? (
        <div className="rounded-xl border border-[#e5e7eb] bg-white p-8 text-center text-xs text-[#6b7280]">
          Loading access points...
        </div>
      ) : tab === 'points' ? (
        <div className="overflow-x-auto rounded-xl border border-[#e5e7eb] bg-white">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#f1f5f9] bg-[#f8fafc] text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
                <th className="px-5 py-3">Name</th>
                <th className="px-4 py-3">Used by routes</th>
                <th className="px-4 py-3">Devices</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9] text-xs">
              {points.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-[#6b7280]">
                    No access points yet.
                  </td>
                </tr>
              )}
              {points.map((point) => {
                const cameras = [point.devices.entry_camera, point.devices.exit_camera].filter(
                  (device) => device?.paired
                ).length
                const locked = busyId === point.id || Boolean(point.pending_change)
                return (
                  <tr key={point.id}>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-[#111827]">{point.name}</p>
                      <p className="text-[11px] text-[#6b7280]">
                        #{point.id}
                        {point.description ? ` · ${point.description}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[#374151]">
                      {point.used_by_routes.length > 0 ? point.used_by_routes.join(', ') : '-'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[#374151]">
                      {cameras} of 2 cameras · {point.devices.lock_device?.paired ? 1 : 0} of 1 lock
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <Badge tone={point.is_active ? 'green' : 'gray'}>
                          {point.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                        {point.pending_change && (
                          <Badge tone="amber">{point.pending_change.action_label} waiting</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => {
                            setEditing(point)
                            setEditName(point.name)
                            setEditDescription(point.description)
                          }}
                          className={smallButton}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() =>
                            void change(point, {
                              action: point.is_active ? 'deactivate' : 'activate',
                            })
                          }
                          className={smallButton}
                        >
                          {point.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => removePoint(point)}
                          className={`${smallButton} text-red-700`}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-3">
          {(tab === 'approvals' ? pending : history).length === 0 && (
            <div className="rounded-xl border border-[#e5e7eb] bg-white p-8 text-center text-xs text-[#6b7280]">
              {tab === 'approvals' ? 'Nothing is waiting for approval.' : 'No changes recorded yet.'}
            </div>
          )}
          {(tab === 'approvals' ? pending : history).map((item) => (
            <div key={item.id} className="rounded-xl border border-[#e5e7eb] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-[#111827]">{item.access_point_name}</h2>
                    <Badge>{item.action_label}</Badge>
                    <StatusBadge status={item.status} />
                  </div>
                  <ChangeDetails change={item} />
                  <p className="text-[11px] text-[#6b7280]">
                    By {item.requested_by ?? '-'} on {formatDateTime(item.created_at)}
                    {item.reviewed_at
                      ? ` · Reviewed by ${item.reviewed_by ?? '-'} on ${formatDateTime(item.reviewed_at)}`
                      : ''}
                  </p>
                  {item.rejection_reason && (
                    <p className="text-xs text-red-700">Reason: {item.rejection_reason}</p>
                  )}
                </div>
                {tab === 'approvals' && isAdmin && (
                  <ReviewActions
                    onApprove={() => review(item, 'approve')}
                    onReject={(reason) => review(item, 'reject', reason)}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <Modal title="Edit Access Point" onClose={() => setEditing(null)}>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              void change(editing, {
                action: 'update',
                name: editName.trim(),
                description: editDescription.trim(),
              })
            }}
          >
            <label className="block text-xs font-medium text-[#374151]">
              Name *
              <input
                required
                maxLength={150}
                value={editName}
                onChange={(event) => setEditName(event.target.value)}
                className={`mt-1 ${inputClass}`}
              />
            </label>
            <label className="block text-xs font-medium text-[#374151]">
              Description
              <textarea
                rows={2}
                value={editDescription}
                onChange={(event) => setEditDescription(event.target.value)}
                className={`mt-1 ${inputClass}`}
              />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className={plainButton}>
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === editing.id || !editName.trim()}
                className={primaryButton}
              >
                {isAdmin ? 'Save' : 'Send for Approval'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
