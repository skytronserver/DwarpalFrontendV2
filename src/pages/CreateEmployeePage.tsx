import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { EmployeeForm } from '../components/EmployeeForm'
import { getApiError } from '../services/api'
import {
    getDepartmentsStructure,
    type DepartmentItem,
    type DesignationItem,
    type SectionItem,
} from '../services/departmentService'

export default function CreateEmployeePage() {
    const navigate = useNavigate()
    const [departments, setDepartments] = useState<DepartmentItem[]>([])
    const [sections, setSections] = useState<SectionItem[]>([])
    const [designations, setDesignations] = useState<DesignationItem[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState('')

    useEffect(() => {
        let ignore = false

        getDepartmentsStructure()
            .then((res) => {
                if (ignore) return
                setDepartments(res.departments ?? [])
                setSections(res.sections ?? [])
                setDesignations(res.designations ?? [])
            })
            .catch((err) => {
                if (!ignore) {
                    setLoadError(
                        getApiError(err, 'Failed to load departments, sections, and designations.')
                    )
                }
            })
            .finally(() => {
                if (!ignore) setIsLoading(false)
            })

        return () => {
            ignore = true
        }
    }, [])

    return (
        <div className="w-full p-6">
            <button
                type="button"
                onClick={() => navigate('/employees')}
                className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#6b7280] hover:text-[#111827] cursor-pointer"
            >
                <ArrowLeft size={14} />
                Back to Employees
            </button>

            <div className="rounded-xl border border-[#e5e7eb] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                <div className="border-b border-[#f1f5f9] px-6 py-4">
                    <h1 className="text-lg font-bold text-[#111827]">Create Employee</h1>
                </div>

                <div className="p-6">
                    {loadError && (
                        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
                            {loadError}
                        </p>
                    )}

                    {isLoading ? (
                        <p className="text-xs text-[#6b7280]">
                            Loading departments and designations...
                        </p>
                    ) : (
                        <EmployeeForm
                            departments={departments}
                            sections={sections}
                            designations={designations}
                            onSuccess={() =>
                                navigate('/employees', {
                                    state: {
                                        message:
                                            'Employee created successfully (pending Admin approval).',
                                    },
                                })
                            }
                            onCancel={() => navigate('/employees')}
                        />
                    )}
                </div>
            </div>
        </div>
    )
}