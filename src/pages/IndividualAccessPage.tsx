import { useEffect, useState } from 'react'
import { RefreshCw, Search, Users } from 'lucide-react'
import { getApiError } from '../services/api'
import {
  assignIndividualAccess,
  getIndividualAccessOptions,
  getIndividualAccessPeople,
} from '../services/techAdminService'

type RecordValue = Record<string, unknown>

function isRecord(value: unknown): value is RecordValue {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function findRecordArrays(value: unknown, preferredKeys: string[] = []): RecordValue[][] {
  if (Array.isArray(value)) {
    const records = value.filter(isRecord) as RecordValue[]
    return records.length ? [records] : []
  }
  if (!isRecord(value)) return []

  for (const key of preferredKeys) {
    const candidate = value[key]
    if (Array.isArray(candidate) && candidate.some(isRecord)) {
      return [candidate.filter(isRecord) as RecordValue[]]
    }
  }

  const arrays: RecordValue[][] = []
  for (const nested of Object.values(value)) {
    arrays.push(...findRecordArrays(nested))
  }
  return arrays
}

function findNamedRecords(value: unknown, keys: string[]): RecordValue[] {
  if (Array.isArray(value)) {
    return value.filter(isRecord) as RecordValue[]
  }
  if (!isRecord(value)) return []
  for (const key of keys) {
    const candidate = value[key]
    if (Array.isArray(candidate) && candidate.some(isRecord)) {
      return candidate.filter(isRecord) as RecordValue[]
    }
  }
  for (const nested of Object.values(value)) {
    const records = findNamedRecords(nested, keys)
    if (records.length) return records
  }
  return []
}

function getRecords(value: unknown, preferredKeys: string[]): RecordValue[] {
  const named = findNamedRecords(value, preferredKeys)
  if (named.length) return named
  const arrays = findRecordArrays(value, preferredKeys)
  return arrays[0] ?? []
}

function text(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'object') {
    const record = value as RecordValue
    return String(record.name ?? record.full_name ?? record.label ?? record.id ?? '')
  }
  return String(value)
}

function recordLabel(record: RecordValue): string {
  return text(record.full_name ?? record.name ?? record.username ?? record.label) ||
    `#${text(record.id ?? record.user_id ?? record.guest_invitation_id)}`
}

function recordColumns(records: RecordValue[]): string[] {
  const keys = new Set<string>()
  records.slice(0, 20).forEach((record) => {
    Object.keys(record).slice(0, 10).forEach((key) => keys.add(key))
  })
  return Array.from(keys)
}

function displayValue(value: unknown): string {
  if (value === null || value === undefined) return '-'
  if (Array.isArray(value)) {
    const labels = value.map((item) => {
      if (isRecord(item)) return text(item.name ?? item.full_name ?? item.label ?? item.id)
      return text(item)
    }).filter(Boolean)
    return labels.length ? labels.join(', ') : '-'
  }
  if (typeof value === 'object') {
    const record = value as RecordValue
    const label = record.name ?? record.full_name ?? record.label
    if (label !== undefined) return text(label)
    return '-'
  }
  return String(value)
}

function routePoints(route: RecordValue): string {
  const points = route.points
  if (!Array.isArray(points)) return '-'

  return points
    .filter(isRecord)
    .sort((a, b) => Number(a.sequence ?? 0) - Number(b.sequence ?? 0))
    .map((point) => {
      const pointRecord = isRecord(point.access_point) ? point.access_point : point
      const name = text(
        pointRecord.name ??
        point.name ??
        point.access_point_name ??
        point.access_point_id,
      )
      const sequence = text(point.sequence)
      return sequence ? `${sequence}. ${name}` : name
    })
    .filter(Boolean)
    .join(' → ')
}

function renderRouteCards(routes: RecordValue[]) {
  if (routes.length === 0) {
    return <p className="p-4 text-center text-xs text-[#6b7280]">No routes found.</p>
  }

  return (
    <div className="max-h-[420px] space-y-3 overflow-y-auto p-4">
      {routes.map((route, index) => (
        <article key={index} className="rounded-lg border border-[#e5e7eb] p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#111827]">
                {text(route.name ?? route.label ?? route.department ?? route.route_name)}
              </p>
              <p className="mt-0.5 text-xs text-[#6b7280]">
                Route ID: {text(route.id ?? route.route_id)}
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
              {text(route.status ?? 'Active')}
            </span>
          </div>
          <p className="mt-3 text-xs leading-5 text-[#374151]">
            {routePoints(route)}
          </p>
        </article>
      ))}
    </div>
  )
}

export default function IndividualAccessPage() {
  const [peopleResponse, setPeopleResponse] = useState<unknown>(null)
  const [optionsResponse, setOptionsResponse] = useState<unknown>(null)
  const [search, setSearch] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isAssigning, setIsAssigning] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedPersonIndex, setSelectedPersonIndex] = useState('')
  const [assignmentKind, setAssignmentKind] = useState<'single' | 'multiple' | 'route'>('single')
  const [selectedAccessPointId, setSelectedAccessPointId] = useState('')
  const [selectedAccessPointIds, setSelectedAccessPointIds] = useState<string[]>([])
  const [selectedRouteId, setSelectedRouteId] = useState('')

  const load = async () => {
    setIsLoading(true)
    setError('')
    try {
      const [people, options] = await Promise.all([
        getIndividualAccessPeople(),
        getIndividualAccessOptions(),
      ])
      setPeopleResponse(people)
      setOptionsResponse(options)
    } catch (err) {
      setError(getApiError(err, 'Failed to load individual access data.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const people = getRecords(
    peopleResponse,
    ['people', 'users', 'results', 'data'],
  ).filter((record) => {
    const haystack = Object.values(record).map(text).join(' ').toLowerCase()
    return haystack.includes(search.trim().toLowerCase())
  })

  const accessPoints = getRecords(
    optionsResponse,
    ['access_points', 'available_access_points', 'points', 'results', 'data'],
  )
  const routes = getRecords(
    optionsResponse,
    ['routes', 'active_routes', 'approved_routes', 'results', 'data'],
  )

  const selectedPerson =
    selectedPersonIndex === '' ? null : people[Number(selectedPersonIndex)] ?? null

  function isGuestPerson(person: RecordValue): boolean {
    const role = `${text(person.role)} ${text(person.user_type)} ${text(person.type)}`
      .toLowerCase()
    return role.includes('guest') ||
      person.guest_invitation_id !== undefined ||
      person.invitation_id !== undefined
  }

  function personIdentifier(person: RecordValue): number | null {
    const raw = isGuestPerson(person)
      ? person.guest_invitation_id ?? person.invitation_id ?? person.id
      : person.user_id ?? person.id
    const value = Number(text(raw))
    return Number.isFinite(value) && value > 0 ? value : null
  }

  const submitAssignment = async () => {
    if (!selectedPerson) {
      setError('Select a person or guest.')
      return
    }
    const identifier = personIdentifier(selectedPerson)
    if (identifier === null) {
      setError('The selected person does not have a usable identifier.')
      return
    }

    setError('')
    setSuccess('')
    setIsAssigning(true)
    try {
      const guest = isGuestPerson(selectedPerson)
      const target = guest
        ? { guest_invitation_id: identifier }
        : { user_id: identifier }

      if (assignmentKind === 'route') {
        if (!selectedRouteId) {
          setError('Select a route.')
          return
        }
        await assignIndividualAccess({ ...target, route_id: Number(selectedRouteId) } as never)
      } else if (assignmentKind === 'multiple') {
        if (selectedAccessPointIds.length === 0) {
          setError('Select at least one access point.')
          return
        }
        await assignIndividualAccess({
          ...target,
          access_point_ids: selectedAccessPointIds.map(Number),
        } as never)
      } else {
        if (!selectedAccessPointId) {
          setError('Select an access point.')
          return
        }
        await assignIndividualAccess({
          ...target,
          access_point_id: Number(selectedAccessPointId),
        } as never)
      }

      setSuccess('Individual access assigned successfully.')
    } catch (err) {
      setError(getApiError(err, 'Failed to assign individual access.'))
    } finally {
      setIsAssigning(false)
    }
  }

  const renderTable = (records: RecordValue[]) => {
    if (records.length === 0) {
      return <p className="p-4 text-center text-xs text-[#6b7280]">No records found.</p>
    }
    const columns = recordColumns(records)
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#f9fafb] text-[#6b7280]">
            <tr>
              {columns.map((column) => (
                <th key={column} className="whitespace-nowrap px-3 py-2 font-semibold">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {records.map((record, index) => (
              <tr key={index} className="border-t border-[#e5e7eb]">
                {columns.map((column) => (
                  <td key={column} className="max-w-64 px-3 py-2 text-[#374151]">
                    {displayValue(record[column])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="w-full space-y-6 p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold">Individual Access</h1>
          <p className="mt-1 text-xs text-[#6b7280]">
            View organization people and assign individual access
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={isLoading}
          className="inline-flex items-center gap-2 rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-2 text-xs font-semibold"
        >
          <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
          Refresh
        </button>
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

      <section className="rounded-xl border border-[#e5e7eb] bg-white p-5">
        <h2 className="text-sm font-bold">Assign Individual Access</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-semibold">
            Person or guest
            <select
              value={selectedPersonIndex}
              onChange={(event) => setSelectedPersonIndex(event.target.value)}
              className="mt-1 w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm"
            >
              <option value="">Select a person or guest</option>
              {people.map((person, index) => (
                <option key={index} value={index}>{recordLabel(person)} ({text(person.role ?? person.user_type ?? person.type)})</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold">
            Assignment type
            <select
              value={assignmentKind}
              onChange={(event) => setAssignmentKind(event.target.value as 'single' | 'multiple' | 'route')}
              className="mt-1 w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm"
            >
              <option value="single">Single access point</option>
              <option value="multiple">Multiple access points</option>
              <option value="route">Existing route</option>
            </select>
          </label>
          {assignmentKind !== 'route' ? (
            assignmentKind === 'single' ? (
              <label className="text-xs font-semibold">
                Access point
                <select
                  value={selectedAccessPointId}
                  onChange={(event) => setSelectedAccessPointId(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm"
                >
                  <option value="">Select access point</option>
                  {accessPoints.map((point, index) => (
                    <option key={index} value={text(point.id)}>{text(point.name ?? point.label ?? point.id)}</option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="text-xs font-semibold lg:col-span-2">
                Access points (Ctrl/Cmd-click for multiple)
                <select
                  multiple
                  value={selectedAccessPointIds}
                  onChange={(event) => setSelectedAccessPointIds(Array.from(event.target.selectedOptions, (option) => option.value))}
                  className="mt-1 h-24 w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm"
                >
                  {accessPoints.map((point, index) => (
                    <option key={index} value={text(point.id)}>{text(point.name ?? point.label ?? point.id)}</option>
                  ))}
                </select>
              </label>
            )
          ) : (
            <label className="text-xs font-semibold">
              Route
              <select
                value={selectedRouteId}
                onChange={(event) => setSelectedRouteId(event.target.value)}
                className="mt-1 w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm"
              >
                <option value="">Select route</option>
                {routes.map((route, index) => (
                  <option key={index} value={text(route.id ?? route.route_id)}>{text(route.name ?? route.label ?? route.department ?? route.id ?? route.route_id)}</option>
                ))}
              </select>
            </label>
          )}
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => void submitAssignment()}
              disabled={isAssigning}
              className="rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
            >
              {isAssigning ? 'Assigning...' : 'Assign Access'}
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#e5e7eb] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <Users size={17} /> Organization People
          </h2>
          <label className="flex items-center gap-2 rounded-lg border px-3 py-2 text-xs">
            <Search size={14} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search people"
              className="outline-none"
            />
          </label>
        </div>
        {isLoading ? (
          <p className="p-8 text-center text-xs text-[#6b7280]">Loading people...</p>
        ) : people.length === 0 ? (
          <p className="p-8 text-center text-xs text-[#6b7280]">No people found.</p>
        ) : (
          <div className="divide-y">
            {people.map((person, index) => (
              <div key={index} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="text-sm font-semibold">{recordLabel(person)}</p>
                  <p className="mt-0.5 text-xs text-[#6b7280]">
                    {text(person.role ?? person.user_type ?? person.type) || 'User'} ·
                    {' '}{text(person.phone_number ?? person.phone)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-white">
          <h2 className="border-b p-4 text-sm font-bold">Available Access Points</h2>
          {renderTable(accessPoints)}
        </div>
        <div className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-white">
          <h2 className="border-b p-4 text-sm font-bold">Available Routes</h2>
          {renderRouteCards(routes)}
        </div>
      </section>

    </div>
  )
}
