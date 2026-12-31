import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { ReviewActions } from '../components/ReviewActions'
import { Badge, Notice, StatusBadge, formatDateTime, plainButton } from '../components/ui'
import { getApiError } from '../services/api'
import {
  getPendingSetups,
  reviewSetupItems,
  type PendingSetup,
  type SetupItem,
} from '../services/departmentService'

const CHANGE_LABELS: Record<SetupItem['change'], string> = {
  new: 'New',
  edit: 'Edit',
  remove: 'Remove',
}

const KIND_TITLES: [SetupItem['kind'], string][] = [
  ['department', 'Departments'],
  ['section', 'Sections'],
  ['designation', 'Designations'],
]

interface DepartmentApprovalPageProps {
  onApproved?: (message: string) => void
  onCountChange?: (count: number) => void
}

export default function DepartmentApprovalPage({
  onApproved,
  onCountChange,
}: DepartmentApprovalPageProps) {
  const [setups, setSetups] = useState<PendingSetup[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    try {
      const list = await getPendingSetups()
      setSetups(list)
      onCountChange?.(list.length)
    } catch (err) {
      setError(getApiError(err, 'Failed to load pending requests.'))
    } finally {
      setIsLoading(false)
    }
  }, [onCountChange])

  useEffect(() => {
    void load()
  }, [load])

  const review = async (
    setup: PendingSetup,
    items: SetupItem[] | null,
    action: 'approve' | 'reject',
    reason = ''
  ) => {
    setError('')
    setMessage('')
    const what = items ? `"${items[0].name}"` : 'All remaining items'
    try {
      await reviewSetupItems(setup.submission_id, {
        action,
        ...(items ? { items: items.map((item) => item.ref) } : {}),
        ...(action === 'reject' ? { rejection_reason: reason } : {}),
      })
      const text = `${what} ${action === 'approve' ? 'approved' : 'rejected'}.`
      setMessage(text)
      if (action === 'approve') onApproved?.(text)
    } catch (err) {
      setError(getApiError(err, `Failed to ${action} ${what}.`))
    }
    await load()
  }

  return (
    <div className="mt-5 w-full space-y-4">
      <div className="flex justify-end">
        <button type="button" onClick={() => void load()} className={plainButton}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <Notice error={error} message={message} />

      {isLoading ? (
        <div className="rounded-xl border border-[#e5e7eb] bg-white p-8 text-center text-xs text-[#6b7280]">
          Loading requests...
        </div>
      ) : setups.length === 0 ? (
        <div className="rounded-xl border border-[#e5e7eb] bg-white p-8 text-center text-xs text-[#6b7280]">
          Nothing is waiting for approval.
        </div>
      ) : (
        setups.map((setup) => {
          const changes = setup.items.filter((item) => item.status !== 'unchanged')
          const undecided = changes.filter((item) => item.status === 'pending')
          return (
            <section
              key={setup.submission_id}
              className="rounded-xl border border-[#e5e7eb] bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f1f5f9] pb-4">
                <div>
                  <h2 className="text-sm font-bold text-[#111827]">
                    Request #{setup.submission_id}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[#6b7280]">
                    {setup.submitter ? `From ${setup.submitter} · ` : ''}
                    {formatDateTime(setup.submitted_at)}
                  </p>
                </div>
                {undecided.length > 1 && (
                  <ReviewActions
                    approveLabel={`Approve all (${undecided.length})`}
                    rejectLabel="Reject all"
                    onApprove={() => review(setup, null, 'approve')}
                    onReject={(reason) => review(setup, null, 'reject', reason)}
                  />
                )}
              </div>

              {KIND_TITLES.map(([kind, title]) => {
                const rows = changes.filter((item) => item.kind === kind)
                if (rows.length === 0) return null
                return (
                  <div key={kind} className="mt-4">
                    <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
                      {title}
                    </h3>
                    <ul className="divide-y divide-[#f1f5f9]">
                      {rows.map((item) => (
                        <li
                          key={item.ref}
                          className="flex flex-wrap items-center justify-between gap-3 py-3"
                        >
                          <div className="space-y-0.5 text-xs">
                            <p className="flex flex-wrap items-center gap-2 font-semibold text-[#111827]">
                              {item.name}
                              <Badge tone={item.change === 'remove' ? 'red' : 'gray'}>
                                {CHANGE_LABELS[item.change]}
                              </Badge>
                            </p>
                            {item.change === 'edit' &&
                              item.current?.name &&
                              item.current.name !== item.name && (
                                <p className="text-[#6b7280]">Now: {item.current.name}</p>
                              )}
                            {item.department_name && (
                              <p className="text-[#6b7280]">Department: {item.department_name}</p>
                            )}
                            {item.description && (
                              <p className="text-[#6b7280]">{item.description}</p>
                            )}
                            {item.rejection_reason && (
                              <p className="text-red-700">Reason: {item.rejection_reason}</p>
                            )}
                          </div>
                          {item.status === 'pending' ? (
                            <ReviewActions
                              onApprove={() => review(setup, [item], 'approve')}
                              onReject={(reason) => review(setup, [item], 'reject', reason)}
                            />
                          ) : (
                            <StatusBadge status={item.status} />
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </section>
          )
        })
      )}
    </div>
  )
}
