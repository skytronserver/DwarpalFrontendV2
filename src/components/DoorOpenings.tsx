import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { getApiError } from '../services/api'
import { getDoorUnlocks, type DoorUnlock, type UnlockStatus } from '../services/accessPointService'
import { Badge, Notice, formatDateTime, plainButton } from './ui'

const STATUS: Record<UnlockStatus, { label: string; tone: 'green' | 'amber' | 'gray' }> = {
  opened: { label: 'Opened', tone: 'green' },
  waiting: { label: 'Sending', tone: 'amber' },
  sent: { label: 'Sent', tone: 'amber' },
  not_confirmed: { label: 'Not confirmed by lock', tone: 'gray' },
  not_delivered: { label: 'Lock not reached', tone: 'gray' },
}

/** The latest 100 door openings, by the Tech Admin or by a face scan. */
export function DoorOpenings() {
  const [items, setItems] = useState<DoorUnlock[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setItems(await getDoorUnlocks())
      setError('')
    } catch (err) {
      setError(getApiError(err, 'Failed to load door openings.'))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <div className="space-y-4">
      <Notice error={error} message="" />
      <button type="button" onClick={() => void load()} className={plainButton}>
        <RefreshCw size={14} /> Refresh
      </button>
      <div className="overflow-x-auto rounded-xl border border-[#e5e7eb] bg-white">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-[#f1f5f9] bg-[#f8fafc] text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
              <th className="px-5 py-3">Time</th>
              <th className="px-4 py-3">Access point</th>
              <th className="px-4 py-3">Opened by</th>
              <th className="px-4 py-3">Person</th>
              <th className="px-4 py-3">Result</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f1f5f9] text-xs text-[#374151]">
            {items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-[#6b7280]">
                  {isLoading ? 'Loading...' : 'No door has been opened yet.'}
                </td>
              </tr>
            )}
            {items.map((item) => (
              <tr key={item.id}>
                <td className="whitespace-nowrap px-5 py-3">{formatDateTime(item.created_at)}</td>
                <td className="px-4 py-3 font-semibold text-[#111827]">{item.access_point_name}</td>
                <td className="px-4 py-3">{item.source_label}</td>
                <td className="px-4 py-3">{item.person_name || '-'}</td>
                <td className="px-4 py-3">
                  <Badge tone={STATUS[item.status].tone}>{STATUS[item.status].label}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
