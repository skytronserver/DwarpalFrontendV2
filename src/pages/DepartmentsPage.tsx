import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Briefcase, Building2, Layers, Plus, Send, Trash2 } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { getApiError, getStoredRole } from '../services/api'
import {
  getPendingSetups,
  getDepartmentsStructure,
  submitDepartmentSetup,
  type DepartmentItem,
  type DesignationItem,
  type SectionItem,
} from '../services/departmentService'
import DepartmentApprovalPage from './DepartmentApprovalPage'

type TabKey = 'approved' | 'setup' | 'approvals'

function updateItemAt<T>(
  list: T[],
  index: number,
  field: keyof T,
  value: string
): T[] {
  return list.map((item, i) => (i === index ? { ...item, [field]: value } : item))
}

function createKey(name: string, prefix: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return slug ? `${prefix}_${slug}` : ''
}

export default function DepartmentsPage({
  initialTab = 'approved',
}: {
  initialTab?: TabKey
}) {
  const location = useLocation()
  const routeMessage =
    (location.state as { message?: string } | null)?.message ?? ''
  const role = getStoredRole()
  const isHr = role === 'hr'
  const isAdmin = role === 'admin'

  const [activeTab, setActiveTab] = useState<TabKey>(() => {
    if (initialTab === 'approvals' && isAdmin) return 'approvals'
    if (initialTab === 'setup' && isHr) return 'setup'
    return 'approved'
  })
  const [pendingCount, setPendingCount] = useState(0)

  const [approvedDepartments, setApprovedDepartments] = useState<
    DepartmentItem[]
  >([])
  const [approvedSections, setApprovedSections] = useState<SectionItem[]>([])
  const [approvedDesignations, setApprovedDesignations] = useState<
    DesignationItem[]
  >([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState(routeMessage)

  // Draft rows for the Setup / Update form UI
  const [departments, setDepartments] = useState<DepartmentItem[]>([
    { key: '', name: '', description: '' },
  ])
  const [sections, setSections] = useState<SectionItem[]>([])
  const [designations, setDesignations] = useState<DesignationItem[]>([])

  const reloadStructure = useCallback(() => {
    getDepartmentsStructure()
      .then((res) => {
        setApprovedDepartments(res.departments ?? [])
        setApprovedSections(res.sections ?? [])
        setApprovedDesignations(res.designations ?? [])
      })
      .catch((err) => {
        setError(getApiError(err, 'Failed to load approved structure.'))
      })
  }, [])

  useEffect(() => {
    let ignore = false

    Promise.all([
      getDepartmentsStructure(),
      isAdmin ? getPendingSetups().catch(() => []) : Promise.resolve([]),
    ])
      .then(([res, pendingList]) => {
        if (ignore) return
        setApprovedDepartments(res.departments ?? [])
        setApprovedSections(res.sections ?? [])
        setApprovedDesignations(res.designations ?? [])
        if (isAdmin) {
          setPendingCount(pendingList.length)
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(getApiError(err, 'Failed to load approved structure.'))
        }
      })
      .finally(() => {
        if (!ignore) setIsLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [isAdmin])

  const handleSubmitSetup = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setSuccessMessage('')

    const cleanDepartments = departments
      .filter((d) => d.name.trim() || d.description.trim())
      .map((d) => ({
        ...(d.id ? { id: d.id } : {}),
        key: d.key.trim() || createKey(d.name, 'dept'),
        name: d.name.trim(),
        description: d.description.trim(),
      }))

    const cleanSections = sections
      .filter(
        (s) =>
          s.name.trim() ||
          s.description.trim() ||
          (s.department_key ?? '').trim()
      )
      .map((s) => ({
        ...(s.id ? { id: s.id } : {}),
        key: s.key.trim() || createKey(s.name, 'sec'),
        name: s.name.trim(),
        description: s.description.trim(),
        department_key: (s.department_key ?? '').trim(),
      }))

    const cleanDesignations = designations
      .filter((d) => d.name.trim() || d.description.trim())
      .map((d) => ({
        ...(d.id ? { id: d.id } : {}),
        key: d.key.trim() || createKey(d.name, 'desig'),
        name: d.name.trim(),
        description: d.description.trim(),
      }))

    // A section names its department by key, so its department must be part of the request.
    // Departments that already exist are sent unchanged.
    for (const section of cleanSections) {
      if (cleanDepartments.some((d) => d.key === section.department_key)) continue
      const existing = approvedDepartments.find((d) => d.key === section.department_key)
      if (existing) {
        cleanDepartments.push({
          id: existing.id,
          key: existing.key,
          name: existing.name,
          description: existing.description ?? '',
        })
      }
    }

    if (
      cleanDepartments.length === 0 &&
      cleanSections.length === 0 &&
      cleanDesignations.length === 0
    ) {
      setError('Add at least one department, section, or designation to submit.')
      return
    }

    if (
      cleanDepartments.some((d) => !d.name) ||
      cleanSections.some((s) => !s.name || !s.department_key) ||
      cleanDesignations.some((d) => !d.name)
    ) {
      setError(
        'Please fill Name for every item and select a Department for sections.'
      )
      return
    }

    setIsSubmitting(true)
    try {
      const res = await submitDepartmentSetup({
        departments: cleanDepartments,
        sections: cleanSections,
        designations: cleanDesignations,
      })
      const subId = res.submission_id ?? res.id
      setSuccessMessage(
        subId
          ? `Setup submitted for Admin approval. Submission ID: #${subId}`
          : 'Setup submitted for Admin approval.'
      )
      setDepartments([{ key: '', name: '', description: '' }])
      setSections([])
      setDesignations([])
      setActiveTab('approved')
    } catch (err) {
      setError(getApiError(err, 'Failed to submit department setup.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const sectionDepartmentOptions = [
    ...approvedDepartments.map((department) => ({
      key: department.key,
      name: department.name,
    })),
    ...departments
      .filter((department) => department.name.trim())
      .map((department) => ({
        key: department.key || createKey(department.name, 'dept'),
        name: department.name,
      })),
  ].filter(
    (department, index, options) =>
      options.findIndex((item) => item.key === department.key) === index
  )

  return (
    <div className="w-full p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
            Organization Structure
          </h1>
          <p className="mt-0.5 text-xs text-[#6b7280]">
            View active departments, sections, and designations
          </p>
        </div>

        {(isHr || isAdmin) && (
          <div className="inline-flex rounded-lg border border-[#e5e7eb] bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveTab('approved')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${activeTab === 'approved'
                ? 'bg-[#e9f7f0] text-[#058c59]'
                : 'text-[#6b7280] hover:text-[#111827]'
                }`}
            >
              Approved Structure
            </button>
            {isHr && (
              <button
                type="button"
                onClick={() => setActiveTab('setup')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${activeTab === 'setup'
                  ? 'bg-[#e9f7f0] text-[#058c59]'
                  : 'text-[#6b7280] hover:text-[#111827]'
                  }`}
              >
                Submit / Update Setup
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab('approvals')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${activeTab === 'approvals'
                  ? 'bg-[#e9f7f0] text-[#058c59]'
                  : 'text-[#6b7280] hover:text-[#111827]'
                  }`}
              >
                Pending Approvals ({pendingCount})
              </button>
            )}
          </div>
        )}
      </div>

      {/* Summary Cards */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-xl border border-[#e5e7eb] bg-white px-5 py-4">
          <div>
            <p className="text-xs font-medium text-[#6b7280]">Departments</p>
            <p className="mt-1.5 text-2xl font-bold text-[#111827]">
              {approvedDepartments.length}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e9f7f0] text-[#058c59]">
            <Building2 size={18} />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-[#e5e7eb] bg-white px-5 py-4">
          <div>
            <p className="text-xs font-medium text-[#6b7280]">Sections</p>
            <p className="mt-1.5 text-2xl font-bold text-[#111827]">
              {approvedSections.length}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e9f7f0] text-[#058c59]">
            <Layers size={18} />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-[#e5e7eb] bg-white px-5 py-4">
          <div>
            <p className="text-xs font-medium text-[#6b7280]">Designations</p>
            <p className="mt-1.5 text-2xl font-bold text-[#111827]">
              {approvedDesignations.length}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e9f7f0] text-[#058c59]">
            <Briefcase size={18} />
          </div>
        </div>
      </div>

      {successMessage && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-[#e9f7f0] px-4 py-2.5 text-xs font-medium text-[#04784c]">
          {successMessage}
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-600">
          {error}
        </div>
      )}

      {/* Tab 1: Approved Structure UI */}
      {activeTab === 'approved' && (
        <div className="mt-5 space-y-5">
          {(
            [
              {
                title: 'Active Departments',
                emptyText: 'No active departments yet.',
                showDepartment: false,
                rows: approvedDepartments.map((dept) => ({
                  id: dept.id,
                  key: dept.key,
                  name: dept.name,
                  description: dept.description,
                  departmentName: '',
                  onEdit: () => {
                    setDepartments([dept])
                    setSections([])
                    setDesignations([])
                    setActiveTab('setup')
                  },
                })),
              },
              {
                title: 'Active Sections',
                emptyText: 'No active sections yet.',
                showDepartment: true,
                rows: approvedSections.map((sec) => ({
                  id: sec.id,
                  key: sec.key,
                  name: sec.name,
                  description: sec.description,
                  departmentName:
                    sec.department?.name ?? sec.department_key ?? '-',
                  onEdit: () => {
                    const matchedDeptKey =
                      sec.department_key ??
                      sec.department?.key ??
                      approvedDepartments.find(
                        (d) => d.id === sec.department?.id
                      )?.key ??
                      ''
                    setDepartments([])
                    setSections([
                      {
                        id: sec.id,
                        key: sec.key,
                        name: sec.name,
                        description: sec.description,
                        department_key: matchedDeptKey,
                      },
                    ])
                    setDesignations([])
                    setActiveTab('setup')
                  },
                })),
              },
              {
                title: 'Active Designations',
                emptyText: 'No active designations yet.',
                showDepartment: false,
                rows: approvedDesignations.map((desig) => ({
                  id: desig.id,
                  key: desig.key,
                  name: desig.name,
                  description: desig.description,
                  departmentName: '',
                  onEdit: () => {
                    setDepartments([])
                    setSections([])
                    setDesignations([desig])
                    setActiveTab('setup')
                  },
                })),
              },
            ] as const
          ).map((table) => (
            <div
              key={table.title}
              className="rounded-xl border border-[#e5e7eb] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
            >
              <div className="border-b border-[#f1f5f9] px-5 py-4">
                <h2 className="text-sm font-bold text-[#111827]">
                  {table.title}
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-[#f1f5f9] text-[10px] font-semibold uppercase tracking-wider text-[#9ca3af]">
                      <th className="px-5 py-3">ID</th>
                      <th className="px-4 py-3">Name</th>
                      {table.showDepartment && (
                        <th className="px-4 py-3">Department</th>
                      )}
                      <th className="px-4 py-3">Description</th>
                      <th className="px-4 py-3">Status</th>
                      {isHr && <th className="px-5 py-3 text-right">Action</th>}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#f1f5f9]">
                    {isLoading ? (
                      <tr>
                        <td
                          colSpan={
                            (table.showDepartment ? 5 : 4) + (isHr ? 1 : 0)
                          }
                          className="px-5 py-8 text-center text-xs text-[#6b7280]"
                        >
                          Loading...
                        </td>
                      </tr>
                    ) : table.rows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={
                            (table.showDepartment ? 5 : 4) + (isHr ? 1 : 0)
                          }
                          className="px-5 py-8 text-center text-xs text-[#6b7280]"
                        >
                          {table.emptyText}
                        </td>
                      </tr>
                    ) : (
                      table.rows.map((row) => (
                        <tr
                          key={row.id ?? row.key}
                          className="hover:bg-slate-50/70"
                        >
                          <td className="px-5 py-3 text-xs font-semibold text-[#6b7280]">
                            #{row.id}
                          </td>
                          <td className="px-4 py-3 text-xs font-semibold text-[#111827]">
                            {row.name}
                          </td>
                          {table.showDepartment && (
                            <td className="px-4 py-3 text-xs text-[#374151]">
                              {row.departmentName}
                            </td>
                          )}
                          <td className="px-4 py-3 text-xs text-[#6b7280]">
                            {row.description || '-'}
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded-full bg-[#e9f7f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#058c59]">
                              Active
                            </span>
                          </td>
                          {isHr && (
                            <td className="px-5 py-3 text-right">
                              <button
                                type="button"
                                onClick={row.onEdit}
                                className="rounded-md border border-[#e5e7eb] bg-white px-2.5 py-1 text-[11px] font-medium text-[#374151] hover:bg-slate-50 cursor-pointer"
                              >
                                Edit
                              </button>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: HR Submit / Update Setup UI */}
      {isHr && activeTab === 'setup' && (
        <form onSubmit={handleSubmitSetup} className="mt-5 space-y-5">
          {/* Departments Form Section */}
          <div className="rounded-xl border border-[#e5e7eb] bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111827]">Departments</h2>
              <button
                type="button"
                onClick={() =>
                  setDepartments((prev) => [
                    ...prev,
                    { key: '', name: '', description: '' },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg bg-[#e9f7f0] px-3 py-1.5 text-xs font-semibold text-[#058c59] hover:bg-[#d7f0e3] cursor-pointer"
              >
                <Plus size={14} /> Add Department
              </button>
            </div>

            <div className="space-y-3">
              {departments.map((dept, index) => (
                <div
                  key={index}
                  className="grid grid-cols-1 gap-3 rounded-lg border border-[#f1f5f9] bg-[#f8fafc] p-3 md:grid-cols-[1fr_1.8fr_auto]"
                >
                  <input
                    placeholder="Name (e.g. Engineering)"
                    value={dept.name}
                    onChange={(e) =>
                      setDepartments((prev) =>
                        updateItemAt(prev, index, 'name', e.target.value)
                      )
                    }
                    className="rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-xs outline-none focus:border-[#058c59]"
                  />
                  <input
                    placeholder="Description"
                    value={dept.description}
                    onChange={(e) =>
                      setDepartments((prev) =>
                        updateItemAt(prev, index, 'description', e.target.value)
                      )
                    }
                    className="rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-xs outline-none focus:border-[#058c59]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDepartments((prev) => prev.filter((_, i) => i !== index))
                    }
                    className="rounded-lg p-2 text-[#6b7280] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    aria-label="Remove department"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Sections Form Section */}
          <div className="rounded-xl border border-[#e5e7eb] bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111827]">
                Sections (Optional)
              </h2>
              <button
                type="button"
                onClick={() =>
                  setSections((prev) => [
                    ...prev,
                    { key: '', name: '', description: '', department_key: '' },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg bg-[#e9f7f0] px-3 py-1.5 text-xs font-semibold text-[#058c59] hover:bg-[#d7f0e3] cursor-pointer"
              >
                <Plus size={14} /> Add Section
              </button>
            </div>

            {sections.length === 0 ? (
              <p className="text-xs text-[#6b7280]">No sections added.</p>
            ) : (
              <div className="space-y-3">
                {sections.map((sec, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-1 gap-3 rounded-lg border border-[#f1f5f9] bg-[#f8fafc] p-3 md:grid-cols-[1fr_1.2fr_1.4fr_auto]"
                  >
                    <select
                      value={sec.department_key ?? ''}
                      onChange={(e) =>
                        setSections((prev) =>
                          updateItemAt(
                            prev,
                            index,
                            'department_key',
                            e.target.value
                          )
                        )
                      }
                      className="rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-xs outline-none focus:border-[#058c59]"
                    >
                      <option value="">Select Department</option>
                      {sectionDepartmentOptions.map((department) => (
                        <option key={department.key} value={department.key}>
                          {department.name}
                        </option>
                      ))}
                    </select>
                    <input
                      placeholder="Name (e.g. Backend Team)"
                      value={sec.name}
                      onChange={(e) =>
                        setSections((prev) =>
                          updateItemAt(prev, index, 'name', e.target.value)
                        )
                      }
                      className="rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-xs outline-none focus:border-[#058c59]"
                    />
                    <input
                      placeholder="Description"
                      value={sec.description}
                      onChange={(e) =>
                        setSections((prev) =>
                          updateItemAt(
                            prev,
                            index,
                            'description',
                            e.target.value
                          )
                        )
                      }
                      className="rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-xs outline-none focus:border-[#058c59]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSections((prev) => prev.filter((_, i) => i !== index))
                      }
                      className="rounded-lg p-2 text-[#6b7280] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      aria-label="Remove section"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Designations Form Section */}
          <div className="rounded-xl border border-[#e5e7eb] bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111827]">Designations</h2>
              <button
                type="button"
                onClick={() =>
                  setDesignations((prev) => [
                    ...prev,
                    { key: '', name: '', description: '' },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg bg-[#e9f7f0] px-3 py-1.5 text-xs font-semibold text-[#058c59] hover:bg-[#d7f0e3] cursor-pointer"
              >
                <Plus size={14} /> Add Designation
              </button>
            </div>

            {designations.length === 0 ? (
              <p className="text-xs text-[#6b7280]">No designations added.</p>
            ) : (
              <div className="space-y-3">
                {designations.map((desig, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-1 gap-3 rounded-lg border border-[#f1f5f9] bg-[#f8fafc] p-3 md:grid-cols-[1.2fr_1.8fr_auto]"
                  >
                    <input
                      placeholder="Name (e.g. Software Engineer)"
                      value={desig.name}
                      onChange={(e) =>
                        setDesignations((prev) =>
                          updateItemAt(prev, index, 'name', e.target.value)
                        )
                      }
                      className="rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-xs outline-none focus:border-[#058c59]"
                    />
                    <input
                      placeholder="Description"
                      value={desig.description}
                      onChange={(e) =>
                        setDesignations((prev) =>
                          updateItemAt(
                            prev,
                            index,
                            'description',
                            e.target.value
                          )
                        )
                      }
                      className="rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-xs outline-none focus:border-[#058c59]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDesignations((prev) =>
                          prev.filter((_, i) => i !== index)
                        )
                      }
                      className="rounded-lg p-2 text-[#6b7280] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      aria-label="Remove designation"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#058c59] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(5,140,89,0.4)] hover:bg-[#04784c] disabled:opacity-70 cursor-pointer"
            >
              <Send size={14} />
              {isSubmitting ? 'Submitting...' : 'Submit Setup for Approval'}
            </button>
          </div>
        </form>
      )}

      {/* Tab 3: Admin Pending Setup Approvals */}
      {isAdmin && activeTab === 'approvals' && (
        <DepartmentApprovalPage
          onCountChange={setPendingCount}
          onApproved={(msg) => {
            setSuccessMessage(msg)
            reloadStructure()
          }}
        />
      )}
    </div>
  )
}
