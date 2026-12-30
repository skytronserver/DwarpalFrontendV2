import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Frown } from 'lucide-react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { DwarpalEmblem } from '../components/DwarpalLogo'
import { getApiError } from '../services/api'
import {
  buildCameraVerificationPath,
  getOrCreateCameraDeviceId,
  getStoredCameraPairing,
  normalizeCameraDirection,
  pairCamera,
  parseCameraPairingResponse,
  saveCameraPairing,
  type StoredCameraPairing,
} from '../services/cameraPairingService'
import {
  verifyCamera,
  type CameraVerificationResponse,
} from '../services/cameraVerificationService'

function readInitialStoredPairing(): {
  pairing: StoredCameraPairing | null
  error: string
} {
  try {
    return { pairing: getStoredCameraPairing(), error: '' }
  } catch (err) {
    return {
      pairing: null,
      error:
        err instanceof Error
          ? err.message
          : 'Saved camera pairing is invalid. Pair this camera again.',
    }
  }
}

export default function CameraVerificationPage() {
  const navigate = useNavigate()
  const { cameraToken, pairingCode } = useParams<{
    cameraToken?: string
    pairingCode?: string
  }>()
  const [searchParams] = useSearchParams()
  const pairingCodeFromUrl =
    searchParams.get('pairing_code') ||
    pairingCode ||
    (cameraToken?.startsWith('DP-') ? cameraToken : null)
  const directCameraToken =
    !pairingCodeFromUrl
      ? cameraToken || searchParams.get('camera_token') || searchParams.get('token')
      : null
  const deviceName = searchParams.get('device_name') || 'Camera'
  const urlDirection = normalizeCameraDirection(searchParams.get('direction'))
  const accessPointIdParam =
    searchParams.get('access_point_id') || searchParams.get('accessPointId')
  const parsedAccessPointId = accessPointIdParam
    ? Number(accessPointIdParam)
    : undefined
  const accessPointId =
    parsedAccessPointId && Number.isInteger(parsedAccessPointId) && parsedAccessPointId > 0
      ? parsedAccessPointId
      : undefined
  const hasDirectUrlPairing = Boolean(directCameraToken && accessPointId)
  const [initialStored] = useState(() =>
    pairingCodeFromUrl || hasDirectUrlPairing
      ? { pairing: null, error: '' }
      : readInitialStoredPairing()
  )
  const [pairedCamera, setPairedCamera] =
    useState<StoredCameraPairing | null>(initialStored.pairing)
  const [pairingStatusError, setPairingStatusError] = useState(
    initialStored.error
  )
  const [isPairing, setIsPairing] = useState(false)
  const pairingAttemptRef = useRef(false)
  const deviceIdRef = useRef(getOrCreateCameraDeviceId())
  const cameraTokenFromUrl = hasDirectUrlPairing
    ? directCameraToken
    : pairedCamera?.camera_access_token
  const pairedAccessPointId = hasDirectUrlPairing
    ? accessPointId
    : pairedCamera?.access_point_id
  const cameraDirection = hasDirectUrlPairing
    ? urlDirection
    : (pairedCamera?.direction ?? urlDirection)
  const cameraPaired = Boolean(cameraTokenFromUrl && pairedAccessPointId)
  const supportsCamera = Boolean(navigator.mediaDevices?.getUserMedia)

  const videoRef = useRef<HTMLVideoElement>(null)
  const captureStartedRef = useRef(false)
  const [cameraCycle, setCameraCycle] = useState(0)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [cameraError, setCameraError] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)
  const [verification, setVerification] =
    useState<CameraVerificationResponse | null>(null)
  const [verificationError, setVerificationError] = useState('')
  const [capturedImage, setCapturedImage] = useState('')

  useEffect(() => {
    if (!hasDirectUrlPairing || !directCameraToken || !accessPointId) return
    saveCameraPairing({
      access_point_id: accessPointId,
      camera_access_token: directCameraToken.trim(),
      device_name: deviceName,
      direction: urlDirection,
    })
  }, [accessPointId, deviceName, directCameraToken, hasDirectUrlPairing, urlDirection])

  useEffect(() => {
    if (!pairingCodeFromUrl || pairingAttemptRef.current) return
    pairingAttemptRef.current = true
    setPairingStatusError('')
    setIsPairing(true)

    pairCamera({
      pairing_code: pairingCodeFromUrl,
      direction: urlDirection,
      device_id: deviceIdRef.current,
      device_name: deviceName,
    })
      .then((response) => {
        const pairing = parseCameraPairingResponse(
          response,
          deviceName,
          urlDirection
        )
        saveCameraPairing(pairing)
        setPairedCamera(pairing)
        navigate(buildCameraVerificationPath(pairing), { replace: true })
      })
      .catch((err) => {
        const apiError = getApiError(err, '')
        setPairingStatusError(
          apiError ||
            (err instanceof Error ? err.message : 'Camera pairing failed.')
        )
      })
      .finally(() => setIsPairing(false))
  }, [deviceName, navigate, pairingCodeFromUrl, urlDirection])

  useEffect(() => {
    if (!cameraPaired) return

    if (!supportsCamera) return

    let active = true
    let cameraStream: MediaStream | undefined

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then((newStream) => {
        if (!active) {
          newStream.getTracks().forEach((track) => track.stop())
          return
        }

        cameraStream = newStream
        setStream(newStream)
      })
      .catch(() => {
        if (active) setCameraError('Unable to access the camera. Check camera permissions.')
      })

    return () => {
      active = false
      cameraStream?.getTracks().forEach((track) => track.stop())
    }
  }, [pairedAccessPointId, cameraCycle, cameraPaired, supportsCamera])

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream
    }
  }, [stream])

  useEffect(() => {
    if (!verification) return

    const timeoutId = window.setTimeout(() => {
      captureStartedRef.current = false
      setCapturedImage('')
      setVerification(null)
      setCameraCycle((current) => current + 1)
    }, 5000)

    return () => window.clearTimeout(timeoutId)
  }, [verification])

  const stopCameraStream = () => {
    stream?.getTracks().forEach((track) => track.stop())
    setStream(null)
  }

  const handleVideoReady = async () => {
    const video = videoRef.current
    if (
      !video ||
      !pairedAccessPointId ||
      captureStartedRef.current ||
      !video.videoWidth ||
      !video.videoHeight
    ) {
      return
    }

    captureStartedRef.current = true
    setIsVerifying(true)
    setVerificationError('')

    try {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 10000))

      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight

      const context = canvas.getContext('2d')
      if (!context) throw new Error('Unable to capture the camera image.')

      context.drawImage(video, 0, 0, canvas.width, canvas.height)

      const imageDataUrl = canvas.toDataURL('image/jpeg', 0.9)
      setCapturedImage(imageDataUrl)

      const result = await verifyCamera({
        access_point_id: pairedAccessPointId,
        request_id: crypto.randomUUID(),
        image_base64: imageDataUrl.slice(imageDataUrl.indexOf(',') + 1),
        direction: cameraDirection,
      }, cameraTokenFromUrl || '')

      setVerification(result)
      stopCameraStream()
    } catch (err) {
      const apiError = getApiError(err, '')
      setVerificationError(
        apiError ||
          (err instanceof Error ? err.message : 'Camera verification failed.')
      )
      stopCameraStream()
    } finally {
      setIsVerifying(false)
    }
  }

  return (
    <main className="dwarpal-grid-bg relative isolate flex min-h-screen flex-col items-center overflow-hidden px-5 py-6 text-white">
      <header className="relative z-10 flex items-center gap-2">
        <DwarpalEmblem className="h-10 w-10 text-[#20b8c2]" />
        <span className="text-3xl font-medium tracking-wide">Dwarpal.AI</span>
      </header>

      <section className="relative z-10 mt-12 flex w-full max-w-md flex-1 flex-col items-center">
        {isPairing && !cameraPaired ? (
          <div className="mt-20 rounded-2xl border border-white/10 bg-[#023622]/75 px-6 py-7 text-center shadow-lg backdrop-blur-sm">
            <h1 className="text-xl font-bold">Pairing camera...</h1>
          </div>
        ) : pairingStatusError ? (
          <div className="mt-20 rounded-2xl border border-white/10 bg-[#023622]/75 px-6 py-7 text-center shadow-lg backdrop-blur-sm">
            <h1 className="text-xl font-bold">Camera pairing failed</h1>
            <p role="alert" className="mt-4 text-sm text-red-200">
              {pairingStatusError}
            </p>
          </div>
        ) : !cameraPaired ? (
          <div className="mt-20 rounded-2xl border border-white/10 bg-[#023622]/75 px-6 py-7 text-center shadow-lg backdrop-blur-sm">
            <h1 className="text-xl font-bold">Camera not set up</h1>
            <p className="mt-4 text-sm text-white/75">
              Open the camera setup link with its token and access point ID.
            </p>
            <p role="alert" className="mt-3 text-xs text-white/75">
              Example: /camera-verification/TOKEN?access_point_id=15
            </p>
          </div>
        ) : cameraError ? (
          <p className="mt-20 text-center">{cameraError}</p>
        ) : !supportsCamera ? (
          <p className="mt-20 text-center">
            Camera access requires HTTPS or localhost.
          </p>
        ) : verification?.access_granted ? (
          <div className="mt-8 flex flex-col items-center text-center">
            {capturedImage && (
              <div className="mb-8 rounded-full bg-gradient-to-br from-[#19c0c8] to-[#087d8d] p-3 shadow-xl">
                <img
                  src={capturedImage}
                  alt="Camera capture"
                  className="h-48 w-48 rounded-full object-cover"
                />
              </div>
            )}
            <CheckCircle2 className="mb-3 h-10 w-10 text-[#35d6b0]" />
            <h1 className="text-3xl font-bold">Welcome!</h1>
            <p className="mt-4 text-2xl font-medium">
              {verification.employee_name}
            </p>
          </div>
        ) : verification && !verification.access_granted ? (
          <div className="mt-20 rounded-2xl border border-white/10 bg-[#023622]/75 px-6 py-7 text-center shadow-lg backdrop-blur-sm">
            <Frown className="mx-auto mb-5 h-10 w-10 text-[#ff6b6b]" />
            <h1 className="text-xl font-bold">
              Sorry! I am unable to recognise you.
            </h1>
            <p className="mt-5 text-lg text-white/75">{verification.message}</p>
          </div>
        ) : verificationError ? (
          <div className="mt-20 text-center">
            <p>{verificationError}</p>
            <button
              type="button"
              onClick={() => {
                captureStartedRef.current = false
                setCapturedImage('')
                setVerification(null)
                setVerificationError('')
                setCameraCycle((current) => current + 1)
              }}
              className="mt-5 rounded-lg border border-white/40 px-4 py-2 text-sm hover:bg-white/10"
            >
              Try again
            </button>
          </div>
        ) : stream ? (
          <>
            <div className="relative w-full max-w-[340px]">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                onCanPlay={() => void handleVideoReady()}
                className="aspect-[3/4] w-full rounded-2xl object-cover"
              />
              {isVerifying && (
                <div className="absolute inset-0 flex items-end justify-center rounded-2xl bg-black/35 px-5 pb-8 text-center">
                  <p className="text-lg font-semibold">
                    Great! Please wait as we check your details.
                  </p>
                </div>
              )}
            </div>
            {!isVerifying && (
              <p className="mt-8 text-center text-lg">
                Please keep your face in view and stay steady.
              </p>
            )}
          </>
        ) : (
          <p className="mt-20 text-center">Starting camera...</p>
        )}
      </section>
    </main>
  )
}