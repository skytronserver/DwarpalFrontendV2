import { useState, type FormEvent } from 'react'
import { validateWithSchema, type FormFieldConfig } from '../formjson/formUtils'
import { ProfileImageInput } from './ProfileImageInput'
import {
  orgAdminFormFields,
  orgAdminInitials,
  orgAdminValidationSchema,
} from '../formjson/orgAdminForm'
import {
  organizationFormFields,
  organizationInitials,
  organizationValidationSchema,
} from '../formjson/organizationForm'
import {
  staffFormFields,
  staffInitials,
  staffValidationSchema,
} from '../formjson/staffForm'
import { getApiError } from '../services/api'
import {
  createOrgAdmin,
  createOrganization,
  type Organization,
} from '../services/organizationService'

interface FieldGridProps {
  fields: FormFieldConfig[]
  values: Record<string, string | File | null>
  errors: Record<string, string>
  onChange: (name: string, value: string | File | null) => void
}

function FieldGrid({ fields, values, errors, onChange }: FieldGridProps) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {fields.map((field) => {
        const fieldError = errors[field.name]
        return (
          <div
            key={field.name}
            className={field.fullWidth ? 'md:col-span-2' : ''}
          >
            <label
              htmlFor={field.name}
              className="mb-1.5 block text-xs font-medium text-[#374151]"
            >
              {field.label}
            </label>

            {field.type === 'file' && field.allowWebcam ? (
              <ProfileImageInput
                id={field.name}
                name={field.name}
                accept={field.accept}
                value={
                  values[field.name] instanceof File
                    ? (values[field.name] as File)
                    : null
                }
                onChange={(file) => onChange(field.name, file)}
                hasError={Boolean(fieldError)}
              />
            ) : field.type === 'file' ? (
              <input
                id={field.name}
                name={field.name}
                type="file"
                accept={field.accept}
                onChange={(e) =>
                  onChange(field.name, e.target.files?.[0] ?? null)
                }
                className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#111827] file:mr-3 file:rounded-md file:border-0 file:bg-[#e9f7f0] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#058c59] outline-none focus:border-[#058c59] focus:ring-2 focus:ring-[#058c59]/15"
              />
            ) : field.type === 'select' ? (
              <select
                id={field.name}
                name={field.name}
                value={String(values[field.name] ?? '')}
                onChange={(e) => onChange(field.name, e.target.value)}
                className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-[#111827] outline-none focus:ring-2 ${fieldError
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                  : 'border-[#d1d5db] focus:border-[#058c59] focus:ring-[#058c59]/15'
                  }`}
              >
                {field.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={field.name}
                name={field.name}
                type={field.type}
                placeholder={field.placeholder || undefined}
                value={String(values[field.name] ?? '')}
                onChange={(e) => onChange(field.name, e.target.value)}
                className={`w-full rounded-lg border px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#9ca3af] outline-none focus:ring-2 ${fieldError
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                  : 'border-[#d1d5db] focus:border-[#058c59] focus:ring-[#058c59]/15'
                  }`}
              />
            )}

            {fieldError && (
              <p className="mt-1 text-[11px] font-medium text-red-600">
                {fieldError}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}

function toFormData(values: Record<string, string | File | null>): FormData {
  const formData = new FormData()
  for (const [key, val] of Object.entries(values)) {
    if (val instanceof File) {
      formData.append(key, val)
    } else if (val !== null && val !== '') {
      formData.append(key, String(val).trim())
    }
  }
  return formData
}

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
  const [values, setValues] = useState<Record<string, string | File | null>>({
    ...organizationInitials,
  })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleFieldChange = (name: string, value: string | File | null) => {
    setValues((prev) => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubmitError('')

    const errors = await validateWithSchema(
      organizationValidationSchema,
      values
    )
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setIsSubmitting(true)
    try {
      await createOrganization(toFormData(values))
      await onSuccess()
    } catch (err) {
      setSubmitError(getApiError(err, 'Failed to create organization.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FieldGrid
        fields={Object.values(organizationFormFields)}
        values={values}
        errors={fieldErrors}
        onChange={handleFieldChange}
      />

      {submitError && (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
          {submitError}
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
  const [values, setValues] = useState<Record<string, string | File | null>>({
    ...orgAdminInitials,
  })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const activeOrgId = preselectedOrg
    ? preselectedOrg.id
    : Number(selectedOrgId || (organizations[0]?.id ?? 0))

  const handleFieldChange = (name: string, value: string | File | null) => {
    setValues((prev) => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubmitError('')

    if (!activeOrgId) {
      setSubmitError('Please select an organization first.')
      return
    }

    const errors = await validateWithSchema(orgAdminValidationSchema, values)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setIsSubmitting(true)
    try {
      await createOrgAdmin({
        first_name: String(values.first_name).trim(),
        last_name: String(values.last_name).trim(),
        email: String(values.email).trim(),
        phone_number: String(values.phone_number).trim(),
        organization: activeOrgId,
        password: String(values.password),
        confirm_password: String(values.confirm_password),
      })
      await onSuccess()
    } catch (err) {
      setSubmitError(getApiError(err, 'Failed to create organization admin.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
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
            value={
              selectedOrgId ||
              (organizations[0] ? String(organizations[0].id) : '')
            }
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

      <FieldGrid
        fields={Object.values(orgAdminFormFields)}
        values={values}
        errors={fieldErrors}
        onChange={handleFieldChange}
      />

      {submitError && (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
          {submitError}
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

interface CreateStaffFormProps {
  submitLabel: string
  onSubmitRequest: (payload: FormData) => Promise<unknown>
  onSuccess: () => void | Promise<void>
  onCancel?: () => void
  cancelLabel?: string
}

export function CreateStaffForm({
  submitLabel,
  onSubmitRequest,
  onSuccess,
  onCancel,
  cancelLabel = 'Cancel',
}: CreateStaffFormProps) {
  const [values, setValues] = useState<Record<string, string | File | null>>({
    ...staffInitials,
  })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleFieldChange = (name: string, value: string | File | null) => {
    setValues((prev) => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubmitError('')

    const errors = await validateWithSchema(staffValidationSchema, values)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setIsSubmitting(true)
    try {
      await onSubmitRequest(toFormData(values))
      await onSuccess()
    } catch (err) {
      setSubmitError(
        getApiError(err, `Failed to ${submitLabel.toLowerCase()}.`)
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FieldGrid
        fields={Object.values(staffFormFields)}
        values={values}
        errors={fieldErrors}
        onChange={handleFieldChange}
      />

      {submitError && (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
          {submitError}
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
          {isSubmitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}
