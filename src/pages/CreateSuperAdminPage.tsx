import { useState, type FormEvent } from 'react'
import { ArrowLeft, Eye, EyeOff } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getApiError } from '../services/api'
import { createSuperAdmin } from '../services/superAdminService'

const INITIAL_FORM = {
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    password: '',
}

export default function CreateSuperAdminPage() {
    const navigate = useNavigate()
    const [form, setForm] = useState(INITIAL_FORM)
    const [showPassword, setShowPassword] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const updateField = (field: keyof typeof form, value: string) => {
        setForm((previous) => ({ ...previous, [field]: value }))
        setError('')
        setSuccess('')
    }

    const submit = async (event: FormEvent) => {
        event.preventDefault()
        setError('')
        setSuccess('')

        if (!form.email.trim()) {
            setError('Email is required.')
            return
        }
        if (!form.phone_number.trim()) {
            setError('Phone number is required.')
            return
        }
        if (form.password.length < 12) {
            setError('Password must be at least 12 characters.')
            return
        }

        setSubmitting(true)
        try {
            const response = await createSuperAdmin({
                first_name: form.first_name.trim(),
                last_name: form.last_name.trim(),
                email: form.email.trim(),
                phone_number: form.phone_number.trim(),
                password: form.password,
            })
            setSuccess(response.message || 'Super Admin created.')
            setForm(INITIAL_FORM)
        } catch (err) {
            setError(getApiError(err, 'Failed to create Super Admin.'))
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="w-full p-6">
            <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#6b7280] hover:text-[#111827]"
            >
                <ArrowLeft size={14} />
                Back to Dashboard
            </button>

            <div className="rounded-xl border border-[#e5e7eb] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                <div className="border-b border-[#f1f5f9] px-6 py-4">
                    <h1 className="text-lg font-bold text-[#111827]">Create Super Admin</h1>
                    <p className="mt-0.5 text-xs text-[#6b7280]">
                        Register a new Super Admin account
                    </p>
                </div>

                <form onSubmit={submit} noValidate className="p-6">
                    {error && (
                        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
                            {error}
                        </div>
                    )}
                    {success && (
                        <div className="mb-5 rounded-lg border border-emerald-200 bg-[#e9f7f0] px-3 py-2 text-xs font-medium text-[#04784c]">
                            {success}
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <label className="text-xs font-medium text-[#374151]">
                            First name
                            <input
                                type="text"
                                value={form.first_name}
                                onChange={(event) => updateField('first_name', event.target.value)}
                                placeholder="Rahul"
                                className="mt-1.5 w-full rounded-lg border border-[#d1d5db] px-3 py-2.5 text-sm outline-none focus:border-[#058c59] focus:ring-2 focus:ring-[#058c59]/15"
                            />
                        </label>

                        <label className="text-xs font-medium text-[#374151]">
                            Last name
                            <input
                                type="text"
                                value={form.last_name}
                                onChange={(event) => updateField('last_name', event.target.value)}
                                placeholder="Sharma"
                                className="mt-1.5 w-full rounded-lg border border-[#d1d5db] px-3 py-2.5 text-sm outline-none focus:border-[#058c59] focus:ring-2 focus:ring-[#058c59]/15"
                            />
                        </label>

                        <label className="text-xs font-medium text-[#374151]">
                            Email <span className="text-red-600">*</span>
                            <input
                                required
                                type="email"
                                value={form.email}
                                onChange={(event) => updateField('email', event.target.value)}
                                placeholder="rahul@example.com"
                                className="mt-1.5 w-full rounded-lg border border-[#d1d5db] px-3 py-2.5 text-sm outline-none focus:border-[#058c59] focus:ring-2 focus:ring-[#058c59]/15"
                            />
                        </label>

                        <label className="text-xs font-medium text-[#374151]">
                            Phone number <span className="text-red-600">*</span>
                            <input
                                required
                                type="tel"
                                value={form.phone_number}
                                onChange={(event) => updateField('phone_number', event.target.value)}
                                placeholder="+919876543210"
                                className="mt-1.5 w-full rounded-lg border border-[#d1d5db] px-3 py-2.5 text-sm outline-none focus:border-[#058c59] focus:ring-2 focus:ring-[#058c59]/15"
                            />
                        </label>

                        <label className="text-xs font-medium text-[#374151] md:col-span-2">
                            Password <span className="text-red-600">*</span>
                            <div className="relative mt-1.5">
                                <input
                                    required
                                    minLength={12}
                                    type={showPassword ? 'text' : 'password'}
                                    value={form.password}
                                    onChange={(event) => updateField('password', event.target.value)}
                                    placeholder="Minimum 12 characters"
                                    className="w-full rounded-lg border border-[#d1d5db] px-3 py-2.5 pr-10 text-sm outline-none focus:border-[#058c59] focus:ring-2 focus:ring-[#058c59]/15"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((visible) => !visible)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b7280]"
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </label>
                    </div>

                    <div className="mt-6 flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={() => navigate('/dashboard')}
                            disabled={submitting}
                            className="rounded-lg border border-[#d1d5db] px-4 py-2 text-xs font-semibold text-[#374151] hover:bg-slate-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(5,140,89,0.4)] hover:bg-[#04784c] disabled:opacity-70"
                        >
                            {submitting ? 'Creating...' : 'Create Super Admin'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
