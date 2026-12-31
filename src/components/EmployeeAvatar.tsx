import { useState } from 'react'
import { ExternalLink, X } from 'lucide-react'
import { openProtectedFile, useProtectedImage } from '../services/protectedFile'

interface EmployeeAvatarProps {
  src?: string | null
  name: string
  initials: string
  size?: 'sm' | 'md' | 'lg'
  previewable?: boolean
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 w-8 text-[11px]',
  md: 'h-10 w-10 text-xs',
  lg: 'h-14 w-14 text-base',
}

/** Displays an employee avatar with fallback initials and optional click-to-zoom modal. */
export function EmployeeAvatar({
  src: fileUrl,
  name,
  initials,
  size = 'sm',
  previewable = true,
}: EmployeeAvatarProps) {
  const src = useProtectedImage(fileUrl)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)

  const sizeClass = SIZE_CLASSES[size]
  const canShowImage = Boolean(src) && failedSrc !== src

  if (!canShowImage || !src || !fileUrl) {
    return (
      <div
        className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full bg-[#e9f7f0] font-bold text-[#058c59]`}
      >
        {initials}
      </div>
    )
  }

  return (
    <>
      {previewable ? (
        <button
          type="button"
          onClick={() => setIsPreviewOpen(true)}
          title="Click to view full photo"
          className="group relative shrink-0 rounded-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#058c59]"
        >
          <img
            src={src}
            alt={name}
            onError={() => setFailedSrc(src)}
            className={`${sizeClass} rounded-full border border-[#e5e7eb] object-cover transition group-hover:ring-2 group-hover:ring-[#058c59]/50`}
          />
        </button>
      ) : (
        <img
          src={src}
          alt={name}
          onError={() => setFailedSrc(src)}
          className={`${sizeClass} shrink-0 rounded-full border border-[#e5e7eb] object-cover`}
        />
      )}

      {previewable && isPreviewOpen && (
        <div
          onClick={() => setIsPreviewOpen(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#e5e7eb] px-5 py-3.5">
              <h3 className="text-sm font-bold text-[#111827]">
                {name} — Profile Photo
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void openProtectedFile(fileUrl)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#e5e7eb] px-2.5 py-1 text-xs font-medium text-[#058c59] hover:bg-[#e9f7f0]"
                >
                  Open
                  <ExternalLink size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsPreviewOpen(false)}
                  aria-label="Close photo preview"
                  className="rounded-lg p-1 text-[#6b7280] hover:bg-slate-100 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex max-h-[75vh] items-center justify-center bg-[#f9fafb] p-4">
              <img
                src={src}
                alt={name}
                className="max-h-[68vh] w-auto max-w-full rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
