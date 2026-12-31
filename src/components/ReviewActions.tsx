import { useState } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'
import { dangerButton, inputClass, plainButton, primaryButton } from './ui'

interface ReviewActionsProps {
  onApprove: () => Promise<void>
  onReject: (reason: string) => Promise<void>
  approveLabel?: string
  rejectLabel?: string
  disabled?: boolean
}

/** Approve and Reject buttons for one request. Rejecting asks for a reason first. */
export function ReviewActions({
  onApprove,
  onReject,
  approveLabel = 'Approve',
  rejectLabel = 'Reject',
  disabled = false,
}: ReviewActionsProps) {
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (task: () => Promise<void>) => {
    setBusy(true)
    try {
      await task()
      setRejecting(false)
      setReason('')
    } finally {
      setBusy(false)
    }
  }

  if (rejecting) {
    return (
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        <input
          autoFocus
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Reason for rejecting"
          aria-label="Reason for rejecting"
          className={`${inputClass} sm:w-64`}
        />
        <button
          type="button"
          disabled={busy || disabled || !reason.trim()}
          onClick={() => void run(() => onReject(reason.trim()))}
          className={dangerButton}
        >
          {busy ? 'Rejecting...' : 'Confirm Reject'}
        </button>
        <button type="button" disabled={busy} onClick={() => setRejecting(false)} className={plainButton}>
          Cancel
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={busy || disabled}
        onClick={() => setRejecting(true)}
        className={dangerButton}
      >
        <XCircle size={14} /> {rejectLabel}
      </button>
      <button
        type="button"
        disabled={busy || disabled}
        onClick={() => void run(onApprove)}
        className={primaryButton}
      >
        <CheckCircle2 size={14} /> {busy ? 'Saving...' : approveLabel}
      </button>
    </div>
  )
}
