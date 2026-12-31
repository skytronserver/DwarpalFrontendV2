import { useCallback, useEffect, useState } from 'react'
import { getApiError } from '../services/api'
import {
  getEmployeeUpdateRequests,
  reviewEmployeeUpdate,
  type EmployeeUpdateRequest,
} from '../services/employeeService'
import { useProtectedImage } from '../services/protectedFile'
import { ProtectedFileLink } from './ProtectedFileLink'
import { ReviewActions } from './ReviewActions'
import { Badge, Notice, formatDateTime } from './ui'

function NewPhoto({ url }: { url: string }) {
  const src = useProtectedImage(url)
  return (
    <div className="flex items-center gap-2 text-xs text-[#374151]">
      <b>New photo:</b>
      {src ? (
        <img src={src} alt="New profile" className="h-16 w-16 rounded-lg border border-[#e5e7eb] object-cover" />
      ) : (
        'Loading...'
      )}
    </div>
  )
}

/** HR edits of employees that wait for the Admin. HR sees only their own requests. */
export function EmployeeEditRequests({
  canReview,
  onCountChange,
  onApproved,
}: {
  canReview: boolean
  onCountChange: (count: number) => void
  onApproved: () => void
}) {
  const [items, setItems] = useState<EmployeeUpdateRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    try {
      const list = await getEmployeeUpdateRequests()
      setItems(list)
      onCountChange(list.length)
    } catch (err) {
      setError(getApiError(err, 'Failed to load edit requests.'))
    } finally {
      setIsLoading(false)
    }
  }, [onCountChange])

  useEffect(() => {
    void load()
  }, [load])

  const review = async (item: EmployeeUpdateRequest, action: 'approve' | 'reject', reason = '') => {
    setError('')
    setMessage('')
    try {
      await reviewEmployeeUpdate(item.id, {
        action,
        ...(action === 'reject' ? { rejection_reason: reason } : {}),
      })
      setMessage(`Edit of ${item.employee_name} ${action === 'approve' ? 'approved' : 'rejected'}.`)
      if (action === 'approve') onApproved()
    } catch (err) {
      setError(getApiError(err, `Failed to ${action} the edit.`))
    }
    await load()
  }

  return (
    <div className="mt-5 space-y-4">
      <Notice error={error} message={message} />
      {isLoading ? (
        <p className="text-xs text-[#6b7280]">Loading edit requests...</p>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-[#e5e7eb] bg-white p-8 text-center text-xs text-[#6b7280]">
          No employee edits are waiting for approval.
        </div>
      ) : (
        items.map((item) => (
          <div key={item.id} className="rounded-xl border border-[#e5e7eb] bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#111827]">{item.employee_name}</h2>
                <p className="mt-0.5 text-[11px] text-[#6b7280]">
                  {item.employee_code} · Requested by {item.requested_by ?? '-'} on{' '}
                  {formatDateTime(item.created_at)}
                </p>
              </div>
              {canReview ? (
                <ReviewActions
                  onApprove={() => review(item, 'approve')}
                  onReject={(reason) => review(item, 'reject', reason)}
                />
              ) : (
                <Badge tone="amber">Waiting for Admin</Badge>
              )}
            </div>
            <div className="mt-3 space-y-2">
              <ul className="space-y-1 text-xs text-[#374151]">
                {item.changes
                  .filter((row) => !['profile_image', 'id_verification_file'].includes(row.key))
                  .map((row) => (
                    <li key={row.key}>
                      <b>{row.field}:</b>{' '}
                      <span className="text-[#6b7280] line-through">{row.before || '-'}</span> →{' '}
                      {row.after || '-'}
                    </li>
                  ))}
              </ul>
              {item.profile_image && <NewPhoto url={item.profile_image} />}
              {item.id_verification_file && (
                <ProtectedFileLink
                  url={item.id_verification_file}
                  className="text-xs font-semibold text-[#058c59] underline"
                >
                  View new ID document
                </ProtectedFileLink>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  )
}
