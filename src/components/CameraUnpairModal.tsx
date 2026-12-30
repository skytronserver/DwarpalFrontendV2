import { useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import { getApiError } from '../services/api'
import {
  clearStoredCameraPairing,
  unpairCamera,
  type UnpairCandidate,
} from '../services/cameraPairingService'

interface CameraUnpairModalProps {
  accessPointId: number
  candidates: UnpairCandidate[]
  initialDeviceId?: number
  initialBindingId?: number
  onClose: () => void
  onUnpaired: (message: string) => void
}

export default function CameraUnpairModal({
  accessPointId,
  candidates,
  initialDeviceId,
  initialBindingId,
  onClose,
  onUnpaired,
}: CameraUnpairModalProps) {
  const defaultDeviceId =
    initialDeviceId !== undefined
      ? String(initialDeviceId)
      : candidates[0]?.deviceId !== undefined
        ? String(candidates[0].deviceId)
        : ''
  const defaultBindingId =
    initialBindingId !== undefined
      ? String(initialBindingId)
      : candidates[0]?.bindingId !== undefined
        ? String(candidates[0].bindingId)
        : ''

  const [selectedBindingIndex, setSelectedBindingIndex] = useState('0')
  const [deviceIdInput, setDeviceIdInput] = useState(defaultDeviceId)
  const [bindingIdInput, setBindingIdInput] = useState(defaultBindingId)
  const [password, setPassword] = useState('')
  const [isUnpairing, setIsUnpairing] = useState(false)
  const [error, setError] = useState('')

  const handleConfirmUnpair = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const deviceId = Number(deviceIdInput.trim())
    const bindingId = Number(bindingIdInput.trim())

    if (!Number.isInteger(deviceId) || deviceId <= 0) {
      setError('Enter a valid positive integer Device ID.')
      return
    }
    if (!Number.isInteger(bindingId) || bindingId <= 0) {
      setError('Enter a valid positive integer Binding ID.')
      return
    }
    if (!password) {
      setError('Enter your password to unpair the camera.')
      return
    }

    setError('')
    setIsUnpairing(true)

    try {
      await unpairCamera(deviceId, {
        binding_id: bindingId,
        password,
      })
      clearStoredCameraPairing(accessPointId)
      onUnpaired('Camera unpaired successfully.')
    } catch (err) {
      setError(getApiError(err, 'Camera unpair request failed.'))
    } finally {
      setIsUnpairing(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isUnpairing) {
          onClose()
        }
      }}
    >
      <form
        onSubmit={handleConfirmUnpair}
        role="dialog"
        aria-modal="true"
        aria-labelledby="unpair-camera-title"
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="unpair-camera-title"
              className="text-lg font-bold text-[#111827]"
            >
              Unpair Camera
            </h2>
            <p className="mt-1 text-xs text-[#6b7280]">
              Confirm the device ID, binding ID, and your password to unpair.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isUnpairing}
            aria-label="Close unpair dialog"
            className="rounded-md p-1 text-[#6b7280] hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        {candidates.length > 1 && (
          <>
            <label
              htmlFor="unpair-camera-binding-select"
              className="mb-1 mt-5 block text-xs font-medium text-[#374151]"
            >
              Paired Binding
            </label>
            <select
              id="unpair-camera-binding-select"
              value={selectedBindingIndex}
              onChange={(event) => {
                const idx = Number(event.target.value)
                setSelectedBindingIndex(event.target.value)
                const chosen = candidates[idx]
                if (chosen) {
                  setDeviceIdInput(
                    chosen.deviceId !== undefined ? String(chosen.deviceId) : ''
                  )
                  setBindingIdInput(
                    chosen.bindingId !== undefined
                      ? String(chosen.bindingId)
                      : ''
                  )
                }
              }}
              className="w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
            >
              {candidates.map((candidate, index) => (
                <option key={`${candidate.label}-${index}`} value={index}>
                  {candidate.label}
                </option>
              ))}
            </select>
          </>
        )}

        <label
          htmlFor="unpair-camera-device-id"
          className="mb-1 mt-5 block text-xs font-medium text-[#374151]"
        >
          Device ID
        </label>
        <input
          id="unpair-camera-device-id"
          type="number"
          min={1}
          step={1}
          value={deviceIdInput}
          onChange={(event) => setDeviceIdInput(event.target.value)}
          required
          autoComplete="off"
          className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
          placeholder="e.g. 1"
        />

        <label
          htmlFor="unpair-camera-binding-id"
          className="mb-1 mt-4 block text-xs font-medium text-[#374151]"
        >
          Binding ID
        </label>
        <input
          id="unpair-camera-binding-id"
          type="number"
          min={1}
          step={1}
          value={bindingIdInput}
          onChange={(event) => setBindingIdInput(event.target.value)}
          required
          autoComplete="off"
          className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
          placeholder="e.g. 5"
        />

        <label
          htmlFor="unpair-camera-password"
          className="mb-1 mt-4 block text-xs font-medium text-[#374151]"
        >
          Password
        </label>
        <input
          id="unpair-camera-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          autoComplete="current-password"
          className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
          placeholder="Enter password"
        />

        {error && (
          <p role="alert" className="mt-3 text-xs text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={
            isUnpairing ||
            !deviceIdInput.trim() ||
            !bindingIdInput.trim() ||
            !password
          }
          className="mt-5 w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isUnpairing ? 'Unpairing...' : 'Confirm Unpair'}
        </button>
      </form>
    </div>
  )
}
