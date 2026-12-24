import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, KeyRound } from 'lucide-react'
import { getApiError } from '../services/api'
import { changePassword } from '../services/authService'

export default function ChangePasswordPage() {
    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')

    const [showCurrent, setShowCurrent] = useState(false)
    const [showNew, setShowNew] = useState(false)
    const [showConfirm, setShowConfirm] = useState(false)

    const [error, setError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setError('')
        setSuccessMessage('')

        if (!currentPassword.trim()) {
            setError('Current password is required.')
            return
        }
        if (newPassword.length < 8) {
            setError('New password must be at least 8 characters.')
            return
        }
        if (newPassword !== confirmPassword) {
            setError('New password and confirm password do not match.')
            return
        }

        setIsSubmitting(true)
        try {
            await changePassword({
                current_password: currentPassword,
                new_password: newPassword,
                confirm_password: confirmPassword,
            })
            setCurrentPassword('')
            setNewPassword('')
            setConfirmPassword('')
            setSuccessMessage('Password updated successfully.')
        } catch (err) {
            setError(getApiError(err, 'Failed to change password.'))
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="w-full p-6 space-y-6">
            <div>
                <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
                    Change Password
                </h1>
                <p className="mt-1 text-xs text-[#6b7280]">
                    Update your account password using your current password
                </p>
            </div>

            <div className="max-w-lg rounded-xl border border-[#e5e7eb] bg-white p-6">
                <div className="mb-5 flex items-center gap-3 border-b border-[#f1f5f9] pb-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e9f7f0] text-[#058c59]">
                        <KeyRound size={18} />
                    </div>
                    <div>
                        <h2 className="text-sm font-bold text-[#111827]">
                            Account Security
                        </h2>
                        <p className="text-xs text-[#6b7280]">
                            Your existing session stays active after updating your password
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {[
                        {
                            id: 'current_password',
                            label: 'Current Password',
                            value: currentPassword,
                            setValue: setCurrentPassword,
                            show: showCurrent,
                            toggleShow: () => setShowCurrent((p) => !p),
                            placeholder: 'Enter current password',
                        },
                        {
                            id: 'new_password',
                            label: 'New Password',
                            value: newPassword,
                            setValue: setNewPassword,
                            show: showNew,
                            toggleShow: () => setShowNew((p) => !p),
                            placeholder: 'Enter new password',
                        },
                        {
                            id: 'confirm_password',
                            label: 'Confirm New Password',
                            value: confirmPassword,
                            setValue: setConfirmPassword,
                            show: showConfirm,
                            toggleShow: () => setShowConfirm((p) => !p),
                            placeholder: 'Re-enter new password',
                        },
                    ].map((field) => (
                        <div key={field.id}>
                            <label
                                htmlFor={field.id}
                                className="mb-1 block text-xs font-medium text-[#374151]"
                            >
                                {field.label}
                            </label>
                            <div className="flex items-center rounded-lg border border-[#d1d5db] bg-white px-3 focus-within:border-[#058c59] focus-within:ring-2 focus-within:ring-[#058c59]/15">
                                <input
                                    id={field.id}
                                    type={field.show ? 'text' : 'password'}
                                    value={field.value}
                                    onChange={(e) => {
                                        field.setValue(e.target.value)
                                        if (error) setError('')
                                        if (successMessage) setSuccessMessage('')
                                    }}
                                    placeholder={field.placeholder}
                                    className="w-full py-2 text-sm text-[#111827] placeholder:text-[#9ca3af] outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={field.toggleShow}
                                    aria-label={field.show ? 'Hide password' : 'Show password'}
                                    className="p-1 text-[#9ca3af] hover:text-[#4b5563] cursor-pointer"
                                >
                                    {field.show ? <EyeOff size={15} /> : <Eye size={15} />}
                                </button>
                            </div>
                        </div>
                    ))}

                    {error && (
                        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                            {error}
                        </p>
                    )}

                    {successMessage && (
                        <p className="rounded-lg border border-[#058c59]/25 bg-[#e9f7f0] px-3 py-2 text-xs font-medium text-[#055e3c]">
                            {successMessage}
                        </p>
                    )}

                    <div className="flex justify-end pt-2">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="rounded-lg bg-[#058c59] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(5,140,89,0.4)] hover:bg-[#04784c] disabled:opacity-70 cursor-pointer"
                        >
                            {isSubmitting ? 'Updating...' : 'Update Password'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}