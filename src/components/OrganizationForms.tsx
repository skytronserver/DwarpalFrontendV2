import { useState, type FormEvent } from 'react'
import { getApiError } from '../services/api'
import {
  adminFields,
  createOrgAdmin,
  createOrganization,
  organizationFields,
  type Organization,
} from '../services/organizationService'

interface CreateOrganizationFormProps {
  onSuccess: () => void | Promise<void>
  onCancel?: () => void
  cancelLabel?: string
}

export function CreateOrganizationForm({
  onSuccess,
  onCancel,
  cancelLabel = 'Cancel',
}: CreateOrganizationFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const formData = new FormData(e.currentTarget)
      await createOrganization(formData)
      await onSuccess()
    } catch (err) {
      setError(getApiError(err, 'Failed to create organization.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {organizationFields.map((field) => (
          <div
            key={field.name}
            className={field.name === 'address' ? 'md:col-span-2' : ''}
          >
            <label
              htmlFor={field.name}
              className="mb-1.5 block text-xs font-medium text-[#374151]"
            >
              {field.label}
            </label>

            <input
              id={field.name}
              name={field.name}
              type={field.type}
              placeholder={field.placeholder || undefined}
              required={field.name !== 'gst_file'}
              className="w-full rounded-lg border border-[#d1d5db] px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#9ca3af] outline-none focus:border-[#058c59] focus:ring-2 focus:ring-[#058c59]/15"
            />
          </div>
        ))}
      </div>

      {error && (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
          {error}
        </p>
      )}

      <div className="mt-6 flex justify-end gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-lg border border-[#d1d5db] px-4 py-2 text-xs font-semibold text-[#374151] hover:bg-slate-50 cursor-pointer"
          >
            {cancelLabel}
          </button>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(5,140,89,0.4)] hover:bg-[#04784c] disabled:opacity-70 cursor-pointer"
        >
          {isSubmitting ? 'Saving...' : 'Create Organization'}
        </button>
      </div>
    </form>
  )
}

interface CreateOrgAdminFormProps {
  organizations: Organization[]
  preselectedOrg?: Organization | null
  isLoadingOrgs?: boolean
  onSuccess: () => void | Promise<void>
  onCancel?: () => void
  cancelLabel?: string
}

export function CreateOrgAdminForm({
  organizations,
  preselectedOrg = null,
  isLoadingOrgs = false,
  onSuccess,
  onCancel,
  cancelLabel = 'Cancel',
}: CreateOrgAdminFormProps) {
  const [selectedOrgId, setSelectedOrgId] = useState(
    preselectedOrg ? String(preselectedOrg.id) : ''
  )
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const activeOrgId = preselectedOrg
    ? preselectedOrg.id
    : Number(selectedOrgId || (organizations[0]?.id ?? 0))

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')

    if (!activeOrgId) {
      setError('Please select an organization first.')
      return
    }

    const formData = new FormData(e.currentTarget)
    const password = String(formData.get('password'))
    const confirmPassword = String(formData.get('confirm_password'))

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setIsSubmitting(true)
    try {
      await createOrgAdmin({
        first_name: String(formData.get('first_name')),
        last_name: String(formData.get('last_name')),
        email: String(formData.get('email')),
        phone_number: String(formData.get('phone_number')),
        organization: activeOrgId,
        password,
        confirm_password: confirmPassword,
      })
      await onSuccess()
    } catch (err) {
      setError(getApiError(err, 'Failed to create organization admin.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="mb-5">
        <label
          htmlFor="admin-org-select"
          className="mb-1.5 block text-xs font-medium text-[#374151]"
        >
          Organization
        </label>

        {preselectedOrg ? (
          <input
            id="admin-org-select"
            value={`#${preselectedOrg.id} — ${preselectedOrg.company_name}`}
            readOnly
            className="w-full rounded-lg border border-[#e5e7eb] bg-slate-50 px-3 py-2.5 text-sm text-[#111827]"
          />
        ) : (
          <select
            id="admin-org-select"
            value={selectedOrgId || (organizations[0] ? String(organizations[0].id) : '')}
            onChange={(e) => setSelectedOrgId(e.target.value)}
            disabled={isLoadingOrgs || organizations.length === 0}
            required
            className="w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2.5 text-sm text-[#111827] outline-none focus:border-[#058c59] focus:ring-2 focus:ring-[#058c59]/15"
          >
            {isLoadingOrgs ? (
              <option value="">Loading organizations...</option>
            ) : organizations.length === 0 ? (
              <option value="">No organizations available</option>
            ) : (
              organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  #{org.id} — {org.company_name}
                </option>
              ))
            )}
          </select>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {adminFields.map((field) => (
          <div key={field.name}>
            <label
              htmlFor={field.name}
              className="mb-1.5 block text-xs font-medium text-[#374151]"
            >
              {field.label}
            </label>

            <input
              id={field.name}
              name={field.name}
              type={field.type}
              placeholder={field.placeholder || undefined}
              required
              className="w-full rounded-lg border border-[#d1d5db] px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#9ca3af] outline-none focus:border-[#058c59] focus:ring-2 focus:ring-[#058c59]/15"
            />
          </div>
        ))}
      </div>

      {error && (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
          {error}
        </p>
      )}

      <div className="mt-6 flex justify-end gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-lg border border-[#d1d5db] px-4 py-2 text-xs font-semibold text-[#374151] hover:bg-slate-50 cursor-pointer"
          >
            {cancelLabel}
          </button>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(5,140,89,0.4)] hover:bg-[#04784c] disabled:opacity-70 cursor-pointer"
        >
          {isSubmitting ? 'Saving...' : 'Create Admin'}
        </button>
      </div>
    </form>
  )
}
