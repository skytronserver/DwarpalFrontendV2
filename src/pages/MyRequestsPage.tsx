import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import {
  Notice,
  PageHeader,
  StatusBadge,
  Tabs,
  formatDateTime,
  inputClass,
  plainButton,
} from '../components/ui'
import { getApiError } from '../services/api'
import { getMyRequests, type MyRequest } from '../services/requestService'

type TabKey = 'pending' | 'approved' | 'rejected' | 'all'

export default function MyRequestsPage() {
  const [requests, setRequests] = useState<MyRequest[]>([])
  const [tab, setTab] = useState<TabKey>('pending')
  const [category, setCategory] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setRequests(await getMyRequests())
      setError('')
    } catch (err) {
      setError(getApiError(err, 'Failed to load your requests.'))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const inCategory = requests.filter((item) => !category || item.category === category)
  const count = (status: string) => inCategory.filter((item) => item.status === status).length
  const visible = inCategory.filter((item) => tab === 'all' || item.status === tab)
  const categories = [...new Set(requests.map((item) => item.category))].sort()

  return (
    <div className="w-full space-y-5 p-6">
      <PageHeader title="My Requests" subtitle="Everything you sent to the Admin and its status">
        <button type="button" onClick={() => void load()} className={plainButton}>
          <RefreshCw size={14} /> Refresh
        </button>
      </PageHeader>
      <Notice error={error} />
      <div className="flex flex-wrap items-center gap-3">
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { key: 'pending', label: `Pending (${count('pending')})` },
            { key: 'approved', label: `Approved (${count('approved')})` },
            { key: 'rejected', label: `Rejected (${count('rejected')})` },
            { key: 'all', label: `All (${inCategory.length})` },
          ]}
        />
        <select
          aria-label="Request type"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className={`${inputClass} sm:w-56`}
        >
          <option value="">All request types</option>
          {categories.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#e5e7eb] bg-white">
        <table className="min-w-full text-left text-xs">
          <thead className="bg-[#f8fafc] text-[#374151]">
            <tr>
              {['Type', 'Request', 'Status', 'Sent', 'Reviewed'].map((title) => (
                <th key={title} className="px-4 py-3 font-semibold">{title}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[#6b7280]">
                  {isLoading ? 'Loading...' : 'No requests here.'}
                </td>
              </tr>
            )}
            {visible.map((item) => (
              <tr key={`${item.category}-${item.id}`} className="border-t border-[#e5e7eb] align-top">
                <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#111827]">
                  {item.category}
                </td>
                <td className="px-4 py-3 text-[#374151]">
                  {item.items && item.items.length > 0 ? (
                    <ul className="space-y-1">
                      {item.items.map((row) => (
                        <li key={row.ref} className="flex flex-wrap items-center gap-2">
                          {row.name}
                          {row.status !== item.status && <StatusBadge status={row.status} />}
                          {row.rejection_reason && row.rejection_reason !== item.rejection_reason && (
                            <span className="text-red-700">{row.rejection_reason}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    item.subject
                  )}
                  {item.rejection_reason && (
                    <p className="mt-1 text-red-700">Reason: {item.rejection_reason}</p>
                  )}
                </td>
                <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                <td className="whitespace-nowrap px-4 py-3">{formatDateTime(item.submitted_at)}</td>
                <td className="whitespace-nowrap px-4 py-3">{formatDateTime(item.reviewed_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
