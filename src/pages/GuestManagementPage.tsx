import { useEffect, useState, type FormEvent } from 'react'
import { Plus, RefreshCw, Trash2, UserPlus } from 'lucide-react'
import { StatusBadge, Tabs } from '../components/ui'
import { getApiError, getStoredRole } from '../services/api'
import {
  createGuestInvitations,
  getMyGuestInvitations,
  requestGuestChange,
  type GuestInput,
  type GuestInvitation,
} from '../services/guestService'
import {
  getAvailableDepartments,
  type AvailableDepartmentItem,
} from '../services/techAdminService'
import GuestApprovalPage from './GuestApprovalPage'

type TabKey = 'guests' | 'approvals'

interface GuestDraft {
  full_name: string
  phone_number: string
  password: string
  visit_start_at: string
  visit_end_at: string
  reason: string
  department_ids: number[]
  address: string
  company: string
  designation: string
}

const createEmptyGuest = (): GuestDraft => ({
  full_name: '',
  phone_number: '',
  password: '',
  visit_start_at: '',
  visit_end_at: '',
  reason: '',
  department_ids: [],
  address: '',
  company: '',
  designation: '',
})

function formatDepartmentList(
  invitation: GuestInvitation,
  availableDepartments: AvailableDepartmentItem[],
): string {
  if (invitation.departments && invitation.departments.length > 0) {
    return invitation.departments
      .map((dept) => {
        if (typeof dept === 'object' && dept !== null) return dept.name
        if (typeof dept === 'string') return dept
        return (
          availableDepartments.find((item) => item.id === dept)?.name ??
          `Department #${dept}`
        )
      })
      .join(', ')
  }
  if (invitation.department_ids && invitation.department_ids.length > 0) {
    return invitation.department_ids
      .map(
        (id) =>
          availableDepartments.find((item) => item.id === id)?.name ??
          `Department #${id}`,
      )
      .join(', ')
  }
  return ''
}

export default function GuestManagementPage({ initialTab = 'guests' }: { initialTab?: TabKey }) {
  // Guests invited by an Admin are approved at once. Everyone else needs Admin approval.
  const isAdmin = getStoredRole() === 'admin'
  const [tab, setTab] = useState<TabKey>(isAdmin ? initialTab : 'guests')
  const [pendingCount, setPendingCount] = useState(0)
  const [guests, setGuests] = useState<GuestDraft[]>([createEmptyGuest()])
  const [departments, setDepartments] = useState<AvailableDepartmentItem[]>([])
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(true)
  const [invitations, setInvitations] = useState<GuestInvitation[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [changeFor, setChangeFor] = useState<number | null>(null)
  const [changeType, setChangeType] = useState<
    'POSTPONEMENT' | 'PREPONEMENT' | 'EXTENSION'
  >('POSTPONEMENT')
  const [changeStart, setChangeStart] = useState('')
  const [changeEnd, setChangeEnd] = useState('')
  const [changeReason, setChangeReason] = useState('')

  const load = async () => {
    setLoading(true)
    setIsLoadingDepartments(true)
    setError('')
    try {
      const [invitationList, deptList] = await Promise.all([
        getMyGuestInvitations(),
        getAvailableDepartments('guests'),
      ])
      setInvitations(invitationList)
      setDepartments(deptList)
    } catch (err) {
      setError(getApiError(err, 'Failed to load guest data.'))
    } finally {
      setLoading(false)
      setIsLoadingDepartments(false)
    }
  }

  useEffect(() => {
    let ignore = false

    Promise.all([getMyGuestInvitations(), getAvailableDepartments('guests')])
      .then(([invitationList, deptList]) => {
        if (ignore) return
        setInvitations(invitationList)
        setDepartments(deptList)
      })
      .catch((err) => {
        if (!ignore) {
          setError(getApiError(err, 'Failed to load guest data.'))
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false)
          setIsLoadingDepartments(false)
        }
      })

    return () => {
      ignore = true
    }
  }, [])

  const updateGuestField = (
    index: number,
    key: Exclude<keyof GuestDraft, 'department_ids'>,
    value: string,
  ) => {
    setGuests((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [key]: value } : item,
      ),
    )
  }

  const toggleGuestDepartment = (index: number, deptId: number) => {
    setGuests((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item
        const exists = item.department_ids.includes(deptId)
        return {
          ...item,
          department_ids: exists
            ? item.department_ids.filter((id) => id !== deptId)
            : [...item.department_ids, deptId],
        }
      }),
    )
  }

  const addGuest = () => {
    setGuests((prev) => [...prev, createEmptyGuest()])
  }

  const removeGuest = (index: number) => {
    setGuests((prev) =>
      prev.length > 1 ? prev.filter((_, idx) => idx !== index) : prev,
    )
  }

  const submitGuests = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    for (let i = 0; i < guests.length; i += 1) {
      const g = guests[i]
      const label = guests.length > 1 ? `Guest #${i + 1}` : 'Guest'
      if (g.department_ids.length === 0) {
        setError(`Select at least one department for ${label}.`)
        return
      }
      if (g.visit_end_at < g.visit_start_at) {
        setError(`Visit end time cannot be before visit start for ${label}.`)
        return
      }
    }

    setSubmitting(true)
    try {
      const payload: GuestInput[] = guests.map((g) => ({
        full_name: g.full_name.trim(),
        phone_number: g.phone_number.trim(),
        password: g.password,
        visit_start_at: new Date(g.visit_start_at).toISOString(),
        visit_end_at: new Date(g.visit_end_at).toISOString(),
        reason: g.reason.trim(),
        department_ids: g.department_ids,
        ...(g.address.trim() ? { address: g.address.trim() } : {}),
        ...(g.company.trim() ? { company: g.company.trim() } : {}),
        ...(g.designation.trim() ? { designation: g.designation.trim() } : {}),
      }))

      await createGuestInvitations(payload)
      setGuests([createEmptyGuest()])
      setSuccess(
        payload.length > 1
          ? `${payload.length} guest invitations ${isAdmin ? 'created and approved' : 'submitted for Admin approval'}.`
          : `Guest invitation ${isAdmin ? 'created and approved' : 'submitted for Admin approval'}.`,
      )
      await load()
    } catch (err) {
      setError(getApiError(err, 'Failed to submit guest invitation.'))
    } finally {
      setSubmitting(false)
    }
  }

  const submitChange = async (event: FormEvent) => {
    event.preventDefault()
    if (changeFor === null) return
    setError('')
    setSuccess('')
    setSubmitting(true)
    try {
      await requestGuestChange(changeFor, {
        change_type: changeType,
        ...(changeType === 'EXTENSION'
          ? {}
          : { requested_start_at: new Date(changeStart).toISOString() }),
        requested_end_at: new Date(changeEnd).toISOString(),
        reason: changeReason,
      })
      setChangeFor(null)
      setChangeReason('')
      setSuccess(isAdmin ? 'Visit changed.' : 'Visit change request submitted for Admin approval.')
      await load()
    } catch (err) {
      setError(getApiError(err, 'Failed to submit visit change request.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="w-full space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold">Guest Management</h1>
          <p className="mt-1 text-xs text-[#6b7280]">
            Invite one or multiple guests and track visit requests
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {tab === 'guests' && (
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={loading ? 'animate-spin' : ''} size={15} />
          Refresh
        </button>
          )}
          {isAdmin && (
            <Tabs
              active={tab}
              onChange={setTab}
              tabs={[
                { key: 'guests', label: 'My Guests' },
                { key: 'approvals', label: `Pending Approvals (${pendingCount})` },
              ]}
            />
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">
          {success}
        </div>
      )}

      {isAdmin && (
        <div className={tab === 'approvals' ? '' : 'hidden'}>
          <GuestApprovalPage embedded onCountChange={setPendingCount} />
        </div>
      )}

      {tab === 'guests' && (
        <>
      <form
        onSubmit={submitGuests}
        className="rounded-xl border border-[#e5e7eb] bg-white p-5 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <UserPlus size={17} />
            Invite Guest{guests.length > 1 ? 's' : ''}
          </h2>
          <button
            type="button"
            onClick={addGuest}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#e9f7f0] px-3 py-1.5 text-xs font-semibold text-[#058c59] hover:bg-[#d7f0e3] cursor-pointer"
          >
            <Plus size={14} />
            Add Another Guest
          </button>
        </div>

        <div className="space-y-4">
          {guests.map((guest, index) => (
            <div
              key={index}
              className="rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-4 space-y-4"
            >
              {guests.length > 1 && (
                <div className="flex items-center justify-between border-b border-[#e5e7eb] pb-2.5">
                  <span className="text-xs font-bold text-[#111827]">
                    Guest #{index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeGuest(index)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 size={13} />
                    Remove
                  </button>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <label className="text-xs font-semibold text-[#374151]">
                  Full Name *
                  <input
                    type="text"
                    required
                    placeholder="Rahul Sharma"
                    value={guest.full_name}
                    onChange={(event) =>
                      updateGuestField(index, 'full_name', event.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm font-normal outline-none focus:border-[#058c59]"
                  />
                </label>

                <label className="text-xs font-semibold text-[#374151]">
                  Phone Number *
                  <input
                    type="tel"
                    required
                    placeholder="9876543210"
                    value={guest.phone_number}
                    onChange={(event) =>
                      updateGuestField(index, 'phone_number', event.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm font-normal outline-none focus:border-[#058c59]"
                  />
                </label>

                <label className="text-xs font-semibold text-[#374151]">
                  Guest Password *
                  <input
                    type="password"
                    required
                    placeholder="Guest@12345"
                    value={guest.password}
                    onChange={(event) =>
                      updateGuestField(index, 'password', event.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm font-normal outline-none focus:border-[#058c59]"
                  />
                </label>

                <label className="text-xs font-semibold text-[#374151]">
                  Visit Start *
                  <input
                    type="datetime-local"
                    required
                    value={guest.visit_start_at}
                    onChange={(event) =>
                      updateGuestField(
                        index,
                        'visit_start_at',
                        event.target.value,
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm font-normal outline-none focus:border-[#058c59]"
                  />
                </label>

                <label className="text-xs font-semibold text-[#374151]">
                  Visit End *
                  <input
                    type="datetime-local"
                    required
                    value={guest.visit_end_at}
                    onChange={(event) =>
                      updateGuestField(index, 'visit_end_at', event.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm font-normal outline-none focus:border-[#058c59]"
                  />
                </label>

                <label className="text-xs font-semibold text-[#374151]">
                  Reason *
                  <input
                    type="text"
                    required
                    placeholder="Project discussion"
                    value={guest.reason}
                    onChange={(event) =>
                      updateGuestField(index, 'reason', event.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm font-normal outline-none focus:border-[#058c59]"
                  />
                </label>

                <label className="text-xs font-semibold text-[#374151]">
                  Address
                  <input
                    type="text"
                    placeholder="Guwahati"
                    value={guest.address}
                    onChange={(event) =>
                      updateGuestField(index, 'address', event.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm font-normal outline-none focus:border-[#058c59]"
                  />
                </label>

                <label className="text-xs font-semibold text-[#374151]">
                  Company
                  <input
                    type="text"
                    placeholder="ABC Technologies"
                    value={guest.company}
                    onChange={(event) =>
                      updateGuestField(index, 'company', event.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm font-normal outline-none focus:border-[#058c59]"
                  />
                </label>

                <label className="text-xs font-semibold text-[#374151]">
                  Designation
                  <input
                    type="text"
                    placeholder="Software Engineer"
                    value={guest.designation}
                    onChange={(event) =>
                      updateGuestField(index, 'designation', event.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm font-normal outline-none focus:border-[#058c59]"
                  />
                </label>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-[#374151]">
                  Departments *
                </p>
                {isLoadingDepartments ? (
                  <p className="text-xs text-[#6b7280]">
                    Loading available departments...
                  </p>
                ) : departments.length === 0 ? (
                  <p className="text-xs text-[#6b7280]">
                    No department has an approved access route yet, so guests cannot be invited.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {departments.map((dept) => {
                      const selected = guest.department_ids.includes(dept.id)
                      return (
                        <button
                          key={dept.id}
                          type="button"
                          onClick={() => toggleGuestDepartment(index, dept.id)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            selected
                              ? 'border-[#058c59] bg-[#e9f7f0] text-[#058c59]'
                              : 'border-[#d1d5db] bg-white text-[#374151] hover:bg-slate-50'
                          }`}
                        >
                          {dept.name}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#04784c] disabled:opacity-60 cursor-pointer"
        >
          {submitting
            ? 'Submitting...'
            : guests.length > 1
              ? `Submit ${guests.length} Invitations`
              : 'Submit Invitation'}
        </button>
      </form>

      <div className="space-y-3">
        <h2 className="text-sm font-bold">My Guests</h2>
        {loading ? (
          <div className="rounded-xl border border-[#e5e7eb] bg-white p-8 text-center text-xs text-[#6b7280]">
            Loading...
          </div>
        ) : invitations.length === 0 ? (
          <div className="rounded-xl border border-[#e5e7eb] bg-white p-8 text-center text-xs text-[#6b7280]">
            No guest invitations yet.
          </div>
        ) : (
          invitations.map((item) => {
            const deptSummary = formatDepartmentList(item, departments)
            return (
              <div
                key={item.id}
                className="rounded-xl border border-[#e5e7eb] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold">{item.full_name}</h3>
                    <p className="mt-1 flex items-center gap-2 text-xs text-[#6b7280]">
                      {item.phone_number} <StatusBadge status={item.status} />
                    </p>
                  </div>
                  {item.status === 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() =>
                        setChangeFor(changeFor === item.id ? null : item.id)
                      }
                      className="rounded-lg border border-[#e5e7eb] px-3 py-2 text-xs font-semibold cursor-pointer"
                    >
                      {isAdmin ? 'Change Schedule' : 'Request Schedule Change'}
                    </button>
                  )}
                </div>

                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                  <p>
                    <b>Visit:</b> {new Date(item.visit_start_at).toLocaleString()}{' '}
                    – {new Date(item.visit_end_at).toLocaleString()}
                  </p>
                  <p>
                    <b>Reason:</b> {item.reason}
                  </p>
                  {deptSummary && (
                    <p>
                      <b>Departments:</b> {deptSummary}
                    </p>
                  )}
                  {item.company && (
                    <p>
                      <b>Company:</b> {item.company}
                    </p>
                  )}
                  {item.designation && (
                    <p>
                      <b>Designation:</b> {item.designation}
                    </p>
                  )}
                  {item.address && (
                    <p>
                      <b>Address:</b> {item.address}
                    </p>
                  )}
                </div>

                {item.rejection_reason && (
                  <p className="mt-2 text-xs text-red-700">
                    Invitation rejection: {item.rejection_reason}
                  </p>
                )}

                {(item.visit_change_requests?.length ?? 0) > 0 && (
                  <div className="mt-3 space-y-1 border-t pt-3 text-xs">
                    {item.visit_change_requests?.map((change) => (
                      <p key={change.id}>
                        {change.change_type}: {change.status}
                        {change.rejection_reason
                          ? ` — ${change.rejection_reason}`
                          : ''}
                      </p>
                    ))}
                  </div>
                )}

                {changeFor === item.id && (
                  <form
                    onSubmit={submitChange}
                    className="mt-4 grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-2"
                  >
                    <label className="text-xs font-semibold">
                      Change type
                      <select
                        value={changeType}
                        onChange={(e) =>
                          setChangeType(e.target.value as typeof changeType)
                        }
                        className="mt-1 w-full rounded border bg-white p-2"
                      >
                        <option>POSTPONEMENT</option>
                        <option>PREPONEMENT</option>
                        <option>EXTENSION</option>
                      </select>
                    </label>
                    {changeType !== 'EXTENSION' && (
                      <label className="text-xs font-semibold">
                        Requested start
                        <input
                          required
                          type="datetime-local"
                          value={changeStart}
                          onChange={(e) => setChangeStart(e.target.value)}
                          className="mt-1 w-full rounded border bg-white p-2"
                        />
                      </label>
                    )}
                    <label className="text-xs font-semibold">
                      Requested end
                      <input
                        required
                        type="datetime-local"
                        value={changeEnd}
                        onChange={(e) => setChangeEnd(e.target.value)}
                        className="mt-1 w-full rounded border bg-white p-2"
                      />
                    </label>
                    <label className="text-xs font-semibold sm:col-span-2">
                      Reason
                      <input
                        required
                        value={changeReason}
                        onChange={(e) => setChangeReason(e.target.value)}
                        className="mt-1 w-full rounded border bg-white p-2"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="rounded bg-[#058c59] px-3 py-2 text-xs font-semibold text-white sm:w-fit cursor-pointer"
                    >
                      {submitting ? 'Submitting...' : 'Submit Request'}
                    </button>
                  </form>
                )}
              </div>
            )
          })
        )}
      </div>
        </>
      )}
    </div>
  )
}
