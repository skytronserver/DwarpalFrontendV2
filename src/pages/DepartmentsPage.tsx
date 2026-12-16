import { useState } from 'react'
import { Briefcase, Building2, Layers, Plus, Send, Trash2 } from 'lucide-react'
import { getStoredRole } from '../services/api'

type TabKey = 'approved' | 'setup'

interface DraftDepartment {
  id?: number
  key: string
  name: string
  description: string
}

interface DraftSection {
  id?: number
  key: string
  name: string
  description: string
  department_key: string
}

interface DraftDesignation {
  id?: number
  key: string
  name: string
  description: string
}

function updateItemAt<T>(
  list: T[],
  index: number,
  field: keyof T,
  value: string
): T[] {
  return list.map((item, i) => (i === index ? { ...item, [field]: value } : item))
}

export default function DepartmentsPage() {
  const role = getStoredRole()
  const isHr = role === 'hr'

  const [activeTab, setActiveTab] = useState<TabKey>('approved')

  const [approvedDepartments] = useState<DraftDepartment[]>([])
  const [approvedSections] = useState<
    (DraftSection & { department?: { id: number; name: string } })[]
  >([])
  const [approvedDesignations] = useState<DraftDesignation[]>([])

  // Draft rows for the Setup / Update form UI
  const [departments, setDepartments] = useState<DraftDepartment[]>([
    { key: '', name: '', description: '' },
  ])
  const [sections, setSections] = useState<DraftSection[]>([])
  const [designations, setDesignations] = useState<DraftDesignation[]>([])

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

        {isHr && (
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
                    setDepartments([])
                    setSections([sec])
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
                      <th className="px-4 py-3">Key</th>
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
                    {table.rows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={
                            (table.showDepartment ? 6 : 5) + (isHr ? 1 : 0)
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
                          <td className="px-4 py-3 font-mono text-xs text-[#374151]">
                            {row.key}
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
        <form onSubmit={(e) => e.preventDefault()} className="mt-5 space-y-5">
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
                  className="grid grid-cols-1 gap-3 rounded-lg border border-[#f1f5f9] bg-[#f8fafc] p-3 md:grid-cols-[1fr_1.2fr_1.8fr_auto]"
                >
                  <input
                    placeholder="Key (e.g. dept_eng)"
                    value={dept.key}
                    onChange={(e) =>
                      setDepartments((prev) =>
                        updateItemAt(prev, index, 'key', e.target.value)
                      )
                    }
                    className="rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-xs outline-none focus:border-[#058c59]"
                  />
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
                    className="grid grid-cols-1 gap-3 rounded-lg border border-[#f1f5f9] bg-[#f8fafc] p-3 md:grid-cols-[1fr_1fr_1fr_1.4fr_auto]"
                  >
                    <input
                      placeholder="Key (e.g. sec_backend)"
                      value={sec.key}
                      onChange={(e) =>
                        setSections((prev) =>
                          updateItemAt(prev, index, 'key', e.target.value)
                        )
                      }
                      className="rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-xs outline-none focus:border-[#058c59]"
                    />
                    <input
                      placeholder="Department Key (e.g. dept_eng)"
                      value={sec.department_key}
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
                    />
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
                    className="grid grid-cols-1 gap-3 rounded-lg border border-[#f1f5f9] bg-[#f8fafc] p-3 md:grid-cols-[1fr_1.2fr_1.8fr_auto]"
                  >
                    <input
                      placeholder="Key (e.g. desig_swe)"
                      value={desig.key}
                      onChange={(e) =>
                        setDesignations((prev) =>
                          updateItemAt(prev, index, 'key', e.target.value)
                        )
                      }
                      className="rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-xs outline-none focus:border-[#058c59]"
                    />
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
              className="inline-flex items-center gap-2 rounded-lg bg-[#058c59] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(5,140,89,0.4)] hover:bg-[#04784c] cursor-pointer"
            >
              <Send size={14} />
              Submit Setup for Approval
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
