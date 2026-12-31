import { useEffect, useState } from 'react'
import { api } from './api'

// Uploaded files need the login token, which <img src> and <a href> cannot send.
const INLINE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']

async function fetchProtectedFile(url: string, signal?: AbortSignal): Promise<Blob> {
  const apiOrigin = new URL(import.meta.env.VITE_API_BASE_URL, window.location.origin).origin
  const target = new URL(url, apiOrigin)
  if (target.origin !== apiOrigin) {
    // Never send the login token to another site.
    throw new Error('Unexpected file location.')
  }
  const { data } = await api.get<Blob>(target.href, { responseType: 'blob', signal })
  return data
}

/** Loads an uploaded image with the login token. Returns null until it is ready. */
export function useProtectedImage(url?: string | null): string | null {
  const [loaded, setLoaded] = useState<{ url: string; objectUrl: string } | null>(null)

  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    let objectUrl: string | null = null

    fetchProtectedFile(url, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return
        objectUrl = URL.createObjectURL(blob)
        setLoaded({ url, objectUrl })
      })
      .catch(() => {
        // The caller keeps showing its placeholder.
      })

    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [url])

  return loaded && loaded.url === url ? loaded.objectUrl : null
}

/** Opens an uploaded file in a new tab. Call it directly from a click handler. */
export async function openProtectedFile(url: string): Promise<void> {
  // Open the tab before waiting, otherwise browsers block it as a popup.
  const tab = window.open('', '_blank')
  try {
    const blob = await fetchProtectedFile(url)
    const objectUrl = URL.createObjectURL(blob)
    if (tab && INLINE_TYPES.includes(blob.type)) {
      tab.location.href = objectUrl
    } else {
      tab?.close()
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = decodeURIComponent(url.split('/').pop() || 'document')
      link.click()
    }
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
  } catch {
    tab?.close()
    window.alert('This file could not be opened. It may be missing, or you may not have access to it.')
  }
}
