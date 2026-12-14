import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { CreateOrgAdminForm } from '../components/OrganizationForms'
import { getApiError } from '../services/api'
import {
  getOrganizations,
  type Organization,
} from '../services/organizationService'

export default function CreateOrgAdminPage() {
  const navigate = useNavigate()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let ignore = false

    getOrganizations()
      .then((list) => {
        if (!ignore) setOrganizations(list)
      })
      .catch((err) => {
        if (!ignore) setLoadError(getApiError(err, 'Failed to load organizations.'))
      })
      .finally(() => {
        if (!ignore) setIsLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [])

  return (
    <div className="mx-auto max-w-3xl px-5 py-6 sm:px-8">
      <button
        type="button"
        onClick={() => navigate('/dashboard')}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#6b7280] hover:text-[#111827] cursor-pointer"
      >
        <ArrowLeft size={14} />
        Back to Dashboard
      </button>

      <div className="rounded-xl border border-[#e5e7eb] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        <div className="border-b border-[#f1f5f9] px-6 py-4">
          <h1 className="text-lg font-bold text-[#111827]">
            Create Organization Admin
          </h1>
          <p className="mt-0.5 text-xs text-[#6b7280]">
            Assign a new administrator to a registered organization
          </p>
        </div>

        <div className="p-6">
          {loadError && (
            <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
              {loadError}
            </p>
          )}

          <CreateOrgAdminForm
            organizations={organizations}
            isLoadingOrgs={isLoading}
            onSuccess={() =>
              navigate('/dashboard', {
                state: { message: 'Organization admin created successfully.' },
              })
            }
            onCancel={() => navigate('/dashboard')}
          />
        </div>
      </div>
    </div>
  )
}
