import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { CreateOrganizationForm } from '../components/OrganizationForms'

export default function CreateOrganizationPage() {
  const navigate = useNavigate()

  return (
    <div className="mx-auto max-w-3xl px-5 py-6 sm:px-8">
      <button
        type="button"
        onClick={() => navigate('/organizations')}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#6b7280] hover:text-[#111827] cursor-pointer"
      >
        <ArrowLeft size={14} />
        Back to Organizations
      </button>

      <div className="rounded-xl border border-[#e5e7eb] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        <div className="border-b border-[#f1f5f9] px-6 py-4">
          <h1 className="text-lg font-bold text-[#111827]">
            Create Organization
          </h1>
          <p className="mt-0.5 text-xs text-[#6b7280]">
            Register a new organization in the system
          </p>
        </div>

        <div className="p-6">
          <CreateOrganizationForm
            onSuccess={() =>
              navigate('/organizations', {
                state: { message: 'Organization created successfully.' },
              })
            }
            onCancel={() => navigate('/organizations')}
          />
        </div>
      </div>
    </div>
  )
}
