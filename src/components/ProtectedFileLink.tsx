import type { ReactNode } from 'react'
import { openProtectedFile } from '../services/protectedFile'

interface ProtectedFileLinkProps {
  url: string
  className?: string
  children: ReactNode
}

/** Link-style button for uploaded files that only signed-in users may open. */
export function ProtectedFileLink({ url, className = '', children }: ProtectedFileLinkProps) {
  return (
    <button
      type="button"
      onClick={() => void openProtectedFile(url)}
      className={`cursor-pointer ${className}`}
    >
      {children}
    </button>
  )
}
