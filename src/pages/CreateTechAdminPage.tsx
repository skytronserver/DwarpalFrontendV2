import { useState } from 'react'
import { CreateStaffForm } from '../components/DynamicForm'
import { createTechAdmin } from '../services/staffService'

export default function CreateTechAdminPage() {
  const [formKey, setFormKey] = useState(0)
  const [successMessage, setSuccessMessage] = useState('')

  return (
    <div className="w-full p-6">
      <div className="rounded-xl border border-[#e5e7eb] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        <div className="border-b border-[#f1f5f9] px-6 py-4">
          <h1 className="text-lg font-bold text-[#111827]">
            Create Tech Admin
          </h1>
          <p className="mt-0.5 text-xs text-[#6b7280]">
            Register a new Tech Admin account under your organization
          </p>
        </div>

        <div className="p-6">
          {successMessage && (
            <div className="mb-5 rounded-xl border border-emerald-200 bg-[#e9f7f0] px-4 py-2.5 text-xs font-medium text-[#04784c]">
              {successMessage}
            </div>
          )}

          <CreateStaffForm
            key={formKey}
            submitLabel="Create Tech Admin"
            onSubmitRequest={createTechAdmin}
            onSuccess={() => {
              setSuccessMessage('Tech Admin account created successfully.')
              setFormKey((prev) => prev + 1)
            }}
          />
        </div>
      </div>
    </div>
  )
}
