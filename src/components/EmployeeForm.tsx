import { useState, type FormEvent } from 'react'
import { ProfileImageInput } from './ProfileImageInput'
import {
    employeeCreateSchema,
    employeeInitials,
    employeeUpdateSchema,
    employmentTypeOptions,
    genderOptions,
    idTypeOptions,
} from '../formjson/employeeForm'
import { validateWithSchema } from '../formjson/formUtils'
import { getApiError } from '../services/api'
import type {
    DepartmentItem,
    DesignationItem,
    SectionItem,
} from '../services/departmentService'
import {
    createEmployee,
    updateEmployee,
    type EmployeeRecord,
} from '../services/employeeService'

interface EmployeeFormProps {
    employee?: EmployeeRecord | null
    departments: DepartmentItem[]
    sections: SectionItem[]
    designations: DesignationItem[]
    /** pendingApproval is true when an HR edit waits for the Admin. */
    onSuccess: (pendingApproval: boolean) => void | Promise<void>
    onCancel?: () => void
}

function getRefId(
    value: number | string | { id: number; name: string } | null | undefined,
    list: { id?: number; name: string }[]
): string {
    if (!value) return ''
    if (typeof value === 'number') return String(value)
    if (typeof value === 'object') return String(value.id)
    const matched = list.find(
        (item) => item.name.toLowerCase() === value.toLowerCase()
    )
    return matched?.id ? String(matched.id) : ''
}

export function EmployeeForm({
    employee = null,
    departments,
    sections,
    designations,
    onSuccess,
    onCancel,
}: EmployeeFormProps) {
    const isEdit = Boolean(employee)

    const initialValues: Record<string, string | File | null> = employee
        ? {
            ...employeeInitials,
            first_name: employee.first_name ?? employee.user?.first_name ?? '',
            last_name: employee.last_name ?? employee.user?.last_name ?? '',
            email: employee.email ?? employee.user?.email ?? '',
            phone_number: employee.phone_number ?? employee.user?.phone_number ?? '',
            date_of_birth: employee.date_of_birth ?? '',
            gender: employee.gender ?? 'male',
            residential_address: employee.residential_address ?? '',
            employee_code: employee.employee_code ?? employee.code ?? '',
            joining_date: employee.joining_date ?? '',
            employment_type: employee.employment_type ?? 'permanent',
            duration: employee.duration ?? '',
            department: getRefId(employee.department, departments),
            section: getRefId(employee.section, sections),
            designation: getRefId(employee.designation, designations),
            id_type: employee.id_type ?? 'PAN',
            id_verification_number: employee.id_verification_number ?? '',
        }
        : { ...employeeInitials }

    const [values, setValues] =
        useState<Record<string, string | File | null>>(initialValues)
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
    const [submitError, setSubmitError] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)

    const handleChange = (name: string, value: string | File | null) => {
        setValues((prev) => ({
            ...prev,
            [name]: value,
            ...(name === 'department' ? { section: '' } : {}),
        }))
        if (fieldErrors[name]) {
            setFieldErrors((prev) => ({ ...prev, [name]: '' }))
        }
    }

    // Filter sections that belong to the selected department
    const filteredSections = sections.filter((sec) => {
        if (!values.department) return true
        if (sec.department?.id) return String(sec.department.id) === values.department
        return true
    })

    const inputClass = (name: string) =>
        `w-full rounded-lg border px-3 py-2 text-sm text-[#111827] placeholder:text-[#9ca3af] outline-none focus:ring-2 ${fieldErrors[name]
            ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
            : 'border-[#d1d5db] focus:border-[#058c59] focus:ring-[#058c59]/15'
        }`

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setSubmitError('')

        const schema = isEdit ? employeeUpdateSchema : employeeCreateSchema
        const errors = await validateWithSchema(schema, values)
        if (Object.keys(errors).length > 0) {
            setFieldErrors(errors)
            return
        }

        setIsSubmitting(true)
        try {
            const hasFiles =
                values.profile_image instanceof File ||
                values.id_verification_file instanceof File

            const payloadObj: Record<string, unknown> = {
                first_name: String(values.first_name).trim(),
                last_name: String(values.last_name).trim(),
                email: String(values.email).trim(),
                phone_number: String(values.phone_number).trim(),
                date_of_birth: values.date_of_birth,
                gender: values.gender,
                residential_address: String(values.residential_address).trim(),
                employee_code: String(values.employee_code).trim(),
                joining_date: values.joining_date,
                employment_type: values.employment_type,
                ...(String(values.duration ?? '').trim()
                    ? { duration: String(values.duration).trim() }
                    : {}),
                department: Number(values.department),
                ...(values.section ? { section: Number(values.section) } : {}),
                designation: Number(values.designation),
                id_type: values.id_type,
                id_verification_number: String(values.id_verification_number).trim(),
            }

            if (!isEdit) {
                payloadObj.password = values.password
                payloadObj.confirm_password = values.confirm_password
            }

            const buildFormData = () => {
                const fd = new FormData()
                for (const [k, v] of Object.entries(payloadObj)) {
                    fd.append(k, String(v))
                }
                if (values.profile_image instanceof File) {
                    fd.append('profile_image', values.profile_image)
                }
                if (values.id_verification_file instanceof File) {
                    fd.append('id_verification_file', values.id_verification_file)
                }
                return fd
            }

            let pendingApproval = false
            if (isEdit && employee) {
                const result = await updateEmployee(
                    employee.id,
                    hasFiles ? buildFormData() : payloadObj
                )
                pendingApproval = result.pendingApproval
            } else {
                await createEmployee(buildFormData())
            }

            await onSuccess(pendingApproval)
        } catch (err) {
            setSubmitError(
                getApiError(
                    err,
                    isEdit ? 'Failed to update employee.' : 'Failed to create employee.'
                )
            )
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} noValidate>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {[
                    { name: 'first_name', label: 'First Name', type: 'text', placeholder: 'Rahul' },
                    { name: 'last_name', label: 'Last Name', type: 'text', placeholder: 'Sharma' },
                    { name: 'email', label: 'Email', type: 'email', placeholder: 'rahul@example.com' },
                    { name: 'phone_number', label: 'Phone Number', type: 'tel', placeholder: '+916000000005' },
                    ...(!isEdit
                        ? [
                            { name: 'password', label: 'Password', type: 'password', placeholder: 'Enter password' },
                            { name: 'confirm_password', label: 'Confirm Password', type: 'password', placeholder: 'Confirm password' },
                        ]
                        : []),
                    { name: 'date_of_birth', label: 'Date of Birth', type: 'date', placeholder: '' },
                    { name: 'employee_code', label: 'Employee Code', type: 'text', placeholder: 'EMP001' },
                    { name: 'joining_date', label: 'Joining Date', type: 'date', placeholder: '' },
                ].map((f) => (
                    <div key={f.name}>
                        <label htmlFor={f.name} className="mb-1 block text-xs font-medium text-[#374151]">
                            {f.label}
                        </label>
                        <input
                            id={f.name}
                            type={f.type}
                            placeholder={f.placeholder || undefined}
                            value={String(values[f.name] ?? '')}
                            onChange={(e) => handleChange(f.name, e.target.value)}
                            className={inputClass(f.name)}
                        />
                        {fieldErrors[f.name] && (
                            <p className="mt-1 text-[11px] font-medium text-red-600">{fieldErrors[f.name]}</p>
                        )}
                    </div>
                ))}

                {/* Gender */}
                <div>
                    <label htmlFor="gender" className="mb-1 block text-xs font-medium text-[#374151]">
                        Gender
                    </label>
                    <select
                        id="gender"
                        value={String(values.gender ?? 'male')}
                        onChange={(e) => handleChange('gender', e.target.value)}
                        className={inputClass('gender')}
                    >
                        {genderOptions.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                    </select>
                </div>

                {/* Employment Type */}
                <div>
                    <label htmlFor="employment_type" className="mb-1 block text-xs font-medium text-[#374151]">
                        Employment Type
                    </label>
                    <select
                        id="employment_type"
                        value={String(values.employment_type ?? 'permanent')}
                        onChange={(e) => handleChange('employment_type', e.target.value)}
                        className={inputClass('employment_type')}
                    >
                        {employmentTypeOptions.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                    </select>
                </div>

                {/* Duration */}
                <div>
                    <label htmlFor="duration" className="mb-1 block text-xs font-medium text-[#374151]">
                        {isEdit ? 'Duration (Optional)' : 'Duration'}
                    </label>
                    <input
                        id="duration"
                        type="text"
                        placeholder="2 years"
                        value={String(values.duration ?? '')}
                        onChange={(e) => handleChange('duration', e.target.value)}
                        className={inputClass('duration')}
                    />
                    {fieldErrors.duration && (
                        <p className="mt-1 text-[11px] font-medium text-red-600">{fieldErrors.duration}</p>
                    )}
                </div>

                {/* Residential Address */}
                <div className="md:col-span-2">
                    <label htmlFor="residential_address" className="mb-1 block text-xs font-medium text-[#374151]">
                        Residential Address
                    </label>
                    <input
                        id="residential_address"
                        type="text"
                        placeholder="Guwahati, Assam"
                        value={String(values.residential_address ?? '')}
                        onChange={(e) => handleChange('residential_address', e.target.value)}
                        className={inputClass('residential_address')}
                    />
                    {fieldErrors.residential_address && (
                        <p className="mt-1 text-[11px] font-medium text-red-600">{fieldErrors.residential_address}</p>
                    )}
                </div>

                {/* Department */}
                <div>
                    <label htmlFor="department" className="mb-1 block text-xs font-medium text-[#374151]">
                        Department
                    </label>
                    <select
                        id="department"
                        value={String(values.department ?? '')}
                        onChange={(e) => handleChange('department', e.target.value)}
                        className={inputClass('department')}
                    >
                        <option value="">Select department</option>
                        {departments.map((d) => (
                            <option key={d.id ?? d.key} value={d.id}>
                                {d.name}
                            </option>
                        ))}
                    </select>
                    {fieldErrors.department && (
                        <p className="mt-1 text-[11px] font-medium text-red-600">{fieldErrors.department}</p>
                    )}
                </div>

                {/* Section (Optional) */}
                <div>
                    <label htmlFor="section" className="mb-1 block text-xs font-medium text-[#374151]">
                        Section (Optional)
                    </label>
                    <select
                        id="section"
                        value={String(values.section ?? '')}
                        onChange={(e) => handleChange('section', e.target.value)}
                        className={inputClass('section')}
                    >
                        <option value="">None</option>
                        {filteredSections.map((s) => (
                            <option key={s.id ?? s.key} value={s.id}>
                                {s.name}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Designation */}
                <div>
                    <label htmlFor="designation" className="mb-1 block text-xs font-medium text-[#374151]">
                        Designation
                    </label>
                    <select
                        id="designation"
                        value={String(values.designation ?? '')}
                        onChange={(e) => handleChange('designation', e.target.value)}
                        className={inputClass('designation')}
                    >
                        <option value="">Select designation</option>
                        {designations.map((g) => (
                            <option key={g.id ?? g.key} value={g.id}>
                                {g.name}
                            </option>
                        ))}
                    </select>
                    {fieldErrors.designation && (
                        <p className="mt-1 text-[11px] font-medium text-red-600">{fieldErrors.designation}</p>
                    )}
                </div>

                {/* ID Type */}
                <div>
                    <label htmlFor="id_type" className="mb-1 block text-xs font-medium text-[#374151]">
                        ID Type
                    </label>
                    <select
                        id="id_type"
                        value={String(values.id_type ?? 'PAN')}
                        onChange={(e) => handleChange('id_type', e.target.value)}
                        className={inputClass('id_type')}
                    >
                        {idTypeOptions.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                    </select>
                </div>

                {/* ID Verification Number */}
                <div>
                    <label htmlFor="id_verification_number" className="mb-1 block text-xs font-medium text-[#374151]">
                        ID Verification Number
                    </label>
                    <input
                        id="id_verification_number"
                        type="text"
                        placeholder="ABCDE1234F"
                        value={String(values.id_verification_number ?? '')}
                        onChange={(e) => handleChange('id_verification_number', e.target.value)}
                        className={inputClass('id_verification_number')}
                    />
                    {fieldErrors.id_verification_number && (
                        <p className="mt-1 text-[11px] font-medium text-red-600">{fieldErrors.id_verification_number}</p>
                    )}
                </div>

                {/* File Uploads */}
                <div>
                    <label htmlFor="profile_image" className="mb-1 block text-xs font-medium text-[#374151]">
                        {isEdit ? 'Profile Image (Optional)' : 'Profile Image'}
                    </label>
                    <ProfileImageInput
                        id="profile_image"
                        value={values.profile_image instanceof File ? values.profile_image : null}
                        onChange={(file) => handleChange('profile_image', file)}
                        hasError={Boolean(fieldErrors.profile_image)}
                    />
                    {fieldErrors.profile_image && (
                        <p className="mt-1 text-[11px] font-medium text-red-600">{fieldErrors.profile_image}</p>
                    )}
                </div>

                <div>
                    <label htmlFor="id_verification_file" className="mb-1 block text-xs font-medium text-[#374151]">
                        {isEdit ? 'ID Document (Optional)' : 'ID Document'}
                    </label>
                    <input
                        id="id_verification_file"
                        type="file"
                        onChange={(e) => handleChange('id_verification_file', e.target.files?.[0] ?? null)}
                        className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-xs text-[#111827] file:mr-3 file:rounded-md file:border-0 file:bg-[#e9f7f0] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#058c59]"
                    />
                    {fieldErrors.id_verification_file && (
                        <p className="mt-1 text-[11px] font-medium text-red-600">{fieldErrors.id_verification_file}</p>
                    )}
                </div>
            </div>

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
                        Cancel
                    </button>
                )}

                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="rounded-lg bg-[#058c59] px-5 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(5,140,89,0.4)] hover:bg-[#04784c] disabled:opacity-70 cursor-pointer"
                >
                    {isSubmitting
                        ? 'Saving...'
                        : isEdit
                            ? 'Save Changes'
                            : 'Create Employee'}
                </button>
            </div>
        </form>
    )
}