import type { ReactNode } from 'react'
import CreateHrPage from '../pages/CreateHrPage'
import CreateOrgAdminPage from '../pages/CreateOrgAdminPage'
import CreateOrganizationPage from '../pages/CreateOrganizationPage'
import CreateTechAdminPage from '../pages/CreateTechAdminPage'
import Dashboard from '../pages/Dashboard'
import DepartmentsPage from '../pages/DepartmentsPage'
import DepartmentApprovalPage from '../pages/DepartmentApprovalPage'
import CreateEmployeePage from '../pages/CreateEmployeePage'
import EmployeeApprovalPage from '../pages/EmployeeApprovalPage'
import EmployeesPage from '../pages/EmployeesPage'
import type { UserRole } from '../services/api'

export interface AppRoute {
  path: string
  element: ReactNode
  roles: UserRole[]
}

// Each route specifies which roles are allowed to open it
export const mainRoutes: AppRoute[] = [
  // Super Admin routes
  { path: '/dashboard', element: <Dashboard />, roles: ['superadmin'] },
  {
    path: '/organizations/create',
    element: <CreateOrganizationPage />,
    roles: ['superadmin'],
  },
  {
    path: '/admins/create',
    element: <CreateOrgAdminPage />,
    roles: ['superadmin'],
  },

  // Organization Admin routes
  { path: '/hr/create', element: <CreateHrPage />, roles: ['admin'] },
  {
    path: '/tech-admin/create',
    element: <CreateTechAdminPage />,
    roles: ['admin'],
  },

  // HR & Admin routes
  {
    path: '/departments',
    element: <DepartmentsPage />,
    roles: ['hr', 'admin'],
  },

  {
    path: '/departments/approval',
    element: <DepartmentApprovalPage />,
    roles: ['admin'],
  },

  // Employee Management routes
  {
    path: '/employees',
    element: <EmployeesPage />,
    roles: ['hr', 'admin'],
  },
  {
    path: '/employees/create',
    element: <CreateEmployeePage />,
    roles: ['hr'],
  },
  {
    path: '/employees/approval',
    element: <EmployeeApprovalPage />,
    roles: ['admin'],
  },

]

