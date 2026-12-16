import { useState } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'

export default function DepartmentApprovalPage() {
    const [submissionId, setSubmissionId] = useState('')
    const [rejectionReason, setRejectionReason] = useState('')

    return (
        <div className="w-full p-6">
            <div className="mb-6">
                <h1 className="text-[22px] font-bold tracking-tight text-[#111827]">
                    Department Setup Approval
                </h1>
                <p className="mt-0.5 text-xs text-[#6b7280]">
                    Approve or reject a submitted department, section, and designation setup
                </p>
            </div>

            <div className="rounded-xl border border-[#e5e7eb] bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                <div className="space-y-5">
                    <div>
                        <label
                            htmlFor="submission-id"
                            className="mb-1.5 block text-xs font-medium text-[#374151]"
                        >
                            Submission ID
                        </label>
                        <input
                            id="submission-id"
                            type="text"
                            placeholder="Enter submission ID (e.g. 1)"
                            value={submissionId}
                            onChange={(e) => setSubmissionId(e.target.value)}
                            className="w-full rounded-lg border border-[#d1d5db] px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#9ca3af] outline-none focus:border-[#058c59] focus:ring-2 focus:ring-[#058c59]/15"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="rejection-reason"
                            className="mb-1.5 block text-xs font-medium text-[#374151]"
                        >
                            Rejection Reason (required only when rejecting)
                        </label>
                        <textarea
                            id="rejection-reason"
                            rows={3}
                            placeholder="Please correct the department configuration and resubmit."
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            className="w-full rounded-lg border border-[#d1d5db] px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#9ca3af] outline-none focus:border-[#058c59] focus:ring-2 focus:ring-[#058c59]/15"
                        />
                    </div>

                    <div className="flex flex-wrap justify-end gap-3 pt-2">
                        <button
                            type="button"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-100 cursor-pointer"
                        >
                            <XCircle size={14} />
                            Reject Setup
                        </button>

                        <button
                            type="button"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#058c59] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(5,140,89,0.4)] hover:bg-[#04784c] cursor-pointer"
                        >
                            <CheckCircle2 size={14} />
                            Approve Setup
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}