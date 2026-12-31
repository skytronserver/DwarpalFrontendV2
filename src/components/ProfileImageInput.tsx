import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { Camera, RefreshCw, Upload, X } from 'lucide-react'

interface ProfileImageInputProps {
  id?: string
  name?: string
  accept?: string
  value: File | null
  onChange: (file: File | null) => void
  hasError?: boolean
}

export function ProfileImageInput({
  id,
  name,
  accept = 'image/*',
  value,
  onChange,
  hasError = false,
}: ProfileImageInputProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  const [cameraOpen, setCameraOpen] = useState(false)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [cameraError, setCameraError] = useState('')
  const [capturedFile, setCapturedFile] = useState<File | null>(null)

  const previewUrl = useMemo(
    () => (value ? URL.createObjectURL(value) : null),
    [value]
  )
  const capturedPreviewUrl = useMemo(
    () => (capturedFile ? URL.createObjectURL(capturedFile) : null),
    [capturedFile]
  )

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  useEffect(() => {
    return () => {
      if (capturedPreviewUrl) URL.revokeObjectURL(capturedPreviewUrl)
    }
  }, [capturedPreviewUrl])

  useEffect(() => {
    if (!cameraOpen || !navigator.mediaDevices?.getUserMedia) return

    let active = true
    let mediaStream: MediaStream | undefined

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then((newStream) => {
        if (!active) {
          newStream.getTracks().forEach((track) => track.stop())
          return
        }
        mediaStream = newStream
        setStream(newStream)
      })
      .catch(() => {
        if (active) {
          setCameraError(
            'Unable to access webcam. Please check camera permissions and try again.'
          )
        }
      })

    return () => {
      active = false
      mediaStream?.getTracks().forEach((track) => track.stop())
    }
  }, [cameraOpen])

  useEffect(() => {
    if (videoRef.current && stream && !capturedPreviewUrl) {
      videoRef.current.srcObject = stream
    }
  }, [stream, capturedPreviewUrl])

  const closeCamera = () => {
    stream?.getTracks().forEach((track) => track.stop())
    setStream(null)
    setCapturedFile(null)
    setCameraError('')
    setCameraOpen(false)
  }

  const openCamera = () => {
    setCapturedFile(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Webcam capture is not supported in this browser or requires HTTPS.'
      )
    } else {
      setCameraError('')
    }
    setCameraOpen(true)
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null
    onChange(file)
  }

  const handleClear = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    onChange(null)
  }

  const handleCapture = () => {
    const video = videoRef.current
    if (!video || !video.videoWidth || !video.videoHeight) return

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    const context = canvas.getContext('2d')
    if (!context) return

    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob(
      (blob) => {
        if (!blob) return
        const file = new File([blob], `webcam-profile-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        })
        setCapturedFile(file)
      },
      'image/jpeg',
      0.92
    )
  }

  const handleUsePhoto = () => {
    if (!capturedFile) return
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    onChange(capturedFile)
    closeCamera()
  }

  return (
    <>
      <div
        className={`flex min-h-[42px] items-center justify-between gap-2 rounded-lg border bg-white px-3 py-1.5 transition-colors ${
          hasError
            ? 'border-red-400 focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-100'
            : 'border-[#d1d5db] focus-within:border-[#058c59] focus-within:ring-2 focus-within:ring-[#058c59]/15'
        }`}
      >
        <input
          ref={fileInputRef}
          id={id}
          name={name}
          type="file"
          accept={accept}
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#e9f7f0] px-2.5 py-1 text-xs font-semibold text-[#058c59] transition-colors hover:bg-[#d7f0e3] cursor-pointer"
          >
            <Upload size={13} />
            <span>Choose File</span>
          </button>

          {previewUrl && (
            <img
              src={previewUrl}
              alt="Selected profile"
              className="h-7 w-7 shrink-0 rounded-md border border-[#e5e7eb] object-cover"
            />
          )}

          <span className="truncate text-xs text-[#374151]">
            {value ? value.name : 'No file chosen'}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {value && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Remove selected image"
              title="Remove image"
              className="flex h-7 w-7 items-center justify-center rounded-md text-[#6b7280] transition-colors hover:bg-red-50 hover:text-red-600 cursor-pointer"
            >
              <X size={14} />
            </button>
          )}

          <button
            type="button"
            onClick={openCamera}
            title="Capture photo with webcam"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#058c59]/25 bg-[#e9f7f0]/60 px-2.5 py-1 text-xs font-semibold text-[#058c59] transition-colors hover:bg-[#d7f0e3] cursor-pointer"
          >
            <Camera size={13} />
            <span>Camera</span>
          </button>
        </div>
      </div>

      {cameraOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="webcam-capture-title"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e5e7eb] px-5 py-3.5">
              <h3
                id="webcam-capture-title"
                className="text-sm font-bold text-[#111827]"
              >
                Capture Profile Photo
              </h3>
              <button
                type="button"
                onClick={closeCamera}
                aria-label="Close camera modal"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6b7280] transition-colors hover:bg-slate-100 hover:text-[#111827] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-950">
                {cameraError ? (
                  <div className="flex h-full items-center justify-center p-6 text-center text-xs text-red-200">
                    {cameraError}
                  </div>
                ) : capturedPreviewUrl ? (
                  <img
                    src={capturedPreviewUrl}
                    alt="Captured profile preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-full w-full scale-x-[-1] object-cover"
                    />
                    {!stream && (
                      <div className="absolute inset-0 flex items-center justify-center text-xs text-white/80">
                        Starting camera...
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="mt-4 flex items-center justify-end gap-2.5">
                {capturedFile ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setCapturedFile(null)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#d1d5db] px-3.5 py-2 text-xs font-semibold text-[#374151] hover:bg-slate-50 cursor-pointer"
                    >
                      <RefreshCw size={13} />
                      <span>Retake</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleUsePhoto}
                      className="rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(5,140,89,0.4)] hover:bg-[#04784c] cursor-pointer"
                    >
                      Use Photo
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={closeCamera}
                      className="rounded-lg border border-[#d1d5db] px-3.5 py-2 text-xs font-semibold text-[#374151] hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleCapture}
                      disabled={!stream || Boolean(cameraError)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(5,140,89,0.4)] hover:bg-[#04784c] disabled:opacity-50 cursor-pointer"
                    >
                      <Camera size={14} />
                      <span>Capture</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
