import { useEffect, useState } from 'react'
import { Building2, Plus, Search, X } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import {
  CreateOrgAdminForm,
  CreateOrganizationForm,
} from '../components/OrganizationForms'
import { getApiError } from '../services/api'
import {
  getOrganizationById,
  getOrganizations,
  organizationFields,
  type Organization,
} from '../services/organizationService'

type ModalType = 'organization' | 'view' | 'admin' | null

export default function Dashboard() {
  const location = useLocation()
  const isOrganizationsRoute = location.pathname === '/organizations'
  const routeMessage =
    (location.state as { message?: string } | null)?.message ?? ''

  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [isLoadingOrgs, setIsLoadingOrgs] = useState(true)
  const [modal, setModal] = useState<ModalType>(null)
  const [selected, setSelected] = useState<Organization | null>(null)
  const [isLoadingDetails, setIsLoadingDetails] = useState(false)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState(routeMessage)

  const loadOrganizations = async () => {
    setIsLoadingOrgs(true)
    try {
      const list = await getOrganizations()
      setOrganizations(list)
    } catch (err) {
      setError(getApiError(err, 'Failed to load organizations.'))
    } finally {
      setIsLoadingOrgs(false)
    }
  }

  useEffect(() => {
    let ignore = false

    getOrganizations()
      .then((list) => {
        if (!ignore) setOrganizations(list)
      })
      .catch((err) => {
        if (!ignore) setError(getApiError(err, 'Failed to load organizations.'))
      })
      .finally(() => {
        if (!ignore) setIsLoadingOrgs(false)
      })

    return () => {
      ignore = true
    }
  }, [])

  const filteredOrganizations = organizations.filter((org) => {
    const query = search.trim().toLowerCase()
    if (!query) return true
    return (
      org.company_name.toLowerCase().includes(query) ||
      String(org.id) === query
    )
  })

  const closeModal = () => {
    setModal(null)
    setError('')
  }

  const openCreateAdminModal = (org?: Organization) => {
    setMessage('')
    setError('')
    setSelected(org ?? null)
    setModal('admin')
  }

  const handleViewOrganization = async (org: Organization) => {
    setMessage('')
    setError('')
    setSelected(org)
    setModal('view')
    setIsLoadingDetails(true)
    try {
      const details = await getOrganizationById(org.id)
      setSelected(details)
    } catch (err) {
      setError(getApiError(err, 'Failed to fetch organization details.'))
    } finally {
      setIsLoadingDetails(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-6 sm:px-8">
      {/* Page Title & Primary Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
            {isOrganizationsRoute ? 'Organizations' : 'Super Admin Dashboard'}
          </h1>
          <p className="mt-0.5 text-xs text-[#6b7280]">
            Manage organizations and assign organization administrators
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => openCreateAdminModal()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d1d5db] bg-white px-4 py-2 text-xs font-semibold text-[#374151] shadow-xs transition-colors hover:bg-slate-50 cursor-pointer"
          >
            <Plus size={14} />
            Create Org Admin
          </button>

          <button
            type="button"
            onClick={() => {
              setMessage('')
              setError('')
              setModal('organization')
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(5,140,89,0.4)] transition-colors hover:bg-[#04784c] cursor-pointer"
          >
            <Plus size={14} />
            Create Organization
          </button>
        </div>
      </div>

      {/* Total Organizations Stat */}
      <div className="mt-6 max-w-xs">
        <div className="flex items-center justify-between rounded-xl border border-[#e5e7eb] bg-white px-5 py-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
          <div>
            <p className="text-xs font-medium text-[#6b7280]">
              Total Organizations
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#111827]">
              {organizations.length}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e9f7f0] text-[#058c59]">
            <Building2 size={18} />
          </div>
        </div>
      </div>

      {message && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-[#e9f7f0] px-4 py-2.5 text-xs font-medium text-[#04784c]">
          {message}
        </div>
      )}

      {error && !modal && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-600">
          {error}
        </div>
      )}

      {/* Organizations Table */}
      <div className="mt-5 rounded-xl border border-[#e5e7eb] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f1f5f9] px-5 py-4">
          <h2 className="text-sm font-bold text-[#111827]">Organizations</h2>

          <div className="flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-[#f8fafc] px-2.5 py-1.5 focus-within:border-[#058c59] focus-within:bg-white">
            <Search size={14} className="text-[#9ca3af]" />
            <input
              type="text"
              placeholder="Search name or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-40 bg-transparent text-xs text-[#111827] placeholder:text-[#9ca3af] outline-none sm:w-52"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#f1f5f9] text-[10px] font-semibold uppercase tracking-wider text-[#9ca3af]">
                <th className="px-5 py-3">ID</th>
                <th className="px-4 py-3">Organization</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">GST Number</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#f1f5f9]">
              {isLoadingOrgs ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-xs text-[#6b7280]"
                  >
                    Loading organizations...
                  </td>
                </tr>
              ) : filteredOrganizations.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-xs text-[#6b7280]"
                  >
                    No organizations found. Click{' '}
                    <span className="font-semibold text-[#058c59]">
                      + Create Organization
                    </span>{' '}
                    to add one.
                  </td>
                </tr>
              ) : (
                filteredOrganizations.map((org) => (
                  <tr
                    key={org.id}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-3.5 text-xs font-semibold text-[#6b7280]">
                      #{org.id}
                    </td>

                    <td className="px-4 py-3.5">
                      <p className="text-xs font-semibold text-[#111827]">
                        {org.company_name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#9ca3af]">
                        {org.address}
                      </p>
                    </td>

                    <td className="px-4 py-3.5">
                      <p className="text-xs text-[#4b5563]">
                        {org.contact_email}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#9ca3af]">
                        {org.contact_phone}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 text-xs text-[#374151]">
                      {org.gst_number || '-'}
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleViewOrganization(org)}
                          className="rounded-md border border-[#e5e7eb] bg-white px-2.5 py-1 text-[11px] font-medium text-[#374151] transition-colors hover:bg-slate-50 cursor-pointer"
                        >
                          View
                        </button>

                        <button
                          type="button"
                          onClick={() => openCreateAdminModal(org)}
                          className="rounded-md bg-[#e9f7f0] px-2.5 py-1 text-[11px] font-semibold text-[#058c59] transition-colors hover:bg-[#d7f0e3] cursor-pointer"
                        >
                          + Add Admin
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#e5e7eb] bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#f1f5f9] px-6 py-4">
              <h2 className="text-base font-bold text-[#111827]">
                {modal === 'organization' && 'Create Organization'}
                {modal === 'view' && 'Organization Details'}
                {modal === 'admin' && 'Create Organization Admin'}
              </h2>

              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="rounded-lg p-1 text-[#6b7280] transition-colors hover:bg-slate-100 hover:text-[#111827] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {modal === 'view' && selected && (
              <div className="p-6">
                {isLoadingDetails ? (
                  <p className="text-xs text-[#6b7280]">
                    Loading organization details...
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div>
                      <p className="text-xs font-medium text-[#6b7280]">
                        Organization ID
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#111827]">
                        #{selected.id}
                      </p>
                    </div>

                    {organizationFields.map((field) => (
                      <div key={field.name}>
                        <p className="text-xs font-medium text-[#6b7280]">
                          {field.label}
                        </p>
                        {field.name === 'gst_file' && selected.gst_file ? (
                          <a
                            href={selected.gst_file}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-block text-sm font-semibold text-[#058c59] underline"
                          >
                            View Document
                          </a>
                        ) : (
                          <p className="mt-1 text-sm font-semibold text-[#111827]">
                            {String(
                              selected[field.name as keyof Organization] || '-'
                            )}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {error && (
                  <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
                    {error}
                  </p>
                )}
              </div>
            )}

            {modal === 'organization' && (
              <div className="p-6">
                <CreateOrganizationForm
                  onSuccess={async () => {
                    await loadOrganizations()
                    setMessage('Organization created successfully.')
                    closeModal()
                  }}
                  onCancel={closeModal}
                />
              </div>
            )}

            {modal === 'admin' && (
              <div className="p-6">
                <CreateOrgAdminForm
                  organizations={organizations}
                  preselectedOrg={selected}
                  onSuccess={() => {
                    setMessage('Organization admin created successfully.')
                    closeModal()
                  }}
                  onCancel={closeModal}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
