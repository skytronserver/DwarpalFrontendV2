import { useState, type FormEvent } from 'react'
import { Plus, ShieldCheck } from 'lucide-react'
import { getApiError } from '../services/api'
import {
  createAccessPoint,
  type AccessPointItem,
} from '../services/techAdminService'

export const SAVED_ACCESS_POINTS_KEY = 'dwarpal_access_points'

function loadSavedAccessPoints(): AccessPointItem[] {
  try {
    const raw = localStorage.getItem(SAVED_ACCESS_POINTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function AccessPointsPage() {
  const [accessPoints, setAccessPoints] = useState<AccessPointItem[]>(() =>
    loadSavedAccessPoints()
  )

  const [name, setName] = useState('')
  const [pointType, setPointType] = useState('')
  const [description, setDescription] = useState('')
  const [isCreating, setIsCreating] = useState(false)

  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const handleCreateAccessPoint = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setSuccessMessage('')

    if (!name.trim()) {
      setError('Access point name is required.')
      return
    }
    if (!pointType.trim()) {
      setError('Point type is required.')
      return
    }

    setIsCreating(true)
    try {
      const created = await createAccessPoint({
        name: name.trim(),
        point_type: pointType.trim(),
        ...(description.trim() ? { description: description.trim() } : {}),
      })
      const nextList = [
        created,
        ...accessPoints.filter((ap) => ap.id !== created.id),
      ]
      setAccessPoints(nextList)
      localStorage.setItem(SAVED_ACCESS_POINTS_KEY, JSON.stringify(nextList))
      setName('')
      setPointType('')
      setDescription('')
      setSuccessMessage(
        `Access Point "${created.name}" (#${created.id}) created.`
      )
    } catch (err) {
      setError(getApiError(err, 'Failed to create access point.'))
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <div className="w-full p-6 space-y-6">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
          Access Points
        </h1>
        <p className="mt-1 text-xs text-[#6b7280]">
          Register physical access points (gates & doors) for your organization
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {successMessage && (
        <div className="rounded-lg border border-[#058c59]/25 bg-[#e9f7f0] px-4 py-3 text-xs font-medium text-[#055e3c]">
          {successMessage}
        </div>
      )}

      {/* 18A: Create Access Point */}
      <div className="max-w-2xl rounded-xl border border-[#e5e7eb] bg-white p-6">
        <div className="mb-4 flex items-center gap-2.5 border-b border-[#f1f5f9] pb-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#e9f7f0] text-[#058c59]">
            <ShieldCheck size={18} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#111827]">
              Create Physical Access Point
            </h2>
            <p className="text-[11px] text-[#6b7280]">
              Add entry gates, exit gates, stairs, floor, or department gates
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateAccessPoint} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151]">
                Access Point Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Main Entry Gate"
                className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151]">
                Point Type *
              </label>
              <input
                type="text"
                value={pointType}
                onChange={(e) => setPointType(e.target.value)}
                placeholder="main_entry"
                className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151]">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Main entry gate of the organization."
              className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#058c59]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isCreating}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(5,140,89,0.4)] hover:bg-[#04784c] disabled:opacity-70 cursor-pointer"
            >
              <Plus size={15} />
              {isCreating ? 'Creating...' : 'Create Access Point'}
            </button>
          </div>
        </form>
      </div>

      {/* Created Access Points Table */}
      <div className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-white">
        <div className="border-b border-[#f1f5f9] px-5 py-3.5">
          <h2 className="text-sm font-bold text-[#111827]">
            Created Access Points ({accessPoints.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#f1f5f9] bg-[#f8fafc] text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
                <th className="px-5 py-3">ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Point Type</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9]">
              {accessPoints.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-xs text-[#6b7280]">
                    No access points created yet. Create one above!
                  </td>
                </tr>
              ) : (
                accessPoints.map((ap) => (
                  <tr key={ap.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 text-xs font-semibold text-[#6b7280]">
                      #{ap.id}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#111827]">
                      {ap.name}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-[#e9f7f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#058c59]">
                        {ap.point_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#6b7280]">
                      {ap.description || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-[#e9f7f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#058c59]">
                        {ap.is_active === false ? 'Inactive' : 'Active'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
