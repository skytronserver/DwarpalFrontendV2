import type { ReactNode } from 'react'
import CreateHrPage from '../pages/CreateHrPage'
import CreateOrgAdminPage from '../pages/CreateOrgAdminPage'
import CreateOrganizationPage from '../pages/CreateOrganizationPage'
import CreateTechAdminPage from '../pages/CreateTechAdminPage'
import MyProfilePage from '../pages/MyProfilePage'
import MyRequestsPage from '../pages/MyRequestsPage'
import RoleDashboard from '../pages/RoleDashboard'
import DepartmentsPage from '../pages/DepartmentsPage'
import CreateEmployeePage from '../pages/CreateEmployeePage'
import EmployeesPage from '../pages/EmployeesPage'
import AssignShiftPage from '../pages/AssignShiftPage'
import ShiftPage from '../pages/ShiftPage'
import HolidaysPage from '../pages/HolidaysPage'
import ChangePasswordPage from '../pages/ChangePasswordPage'
import AccessPointsPage from '../pages/AccessPointsPage'
import DepartmentRoutesPage from '../pages/DepartmentRoutesPage'
import AccessPointAssignmentsPage from '../pages/AccessPointAssignmentsPage'
import AccessRoutesOverviewPage from '../pages/AccessRoutesOverviewPage'
import CameraPairingPage from '../pages/CameraPairingPage'
import GuestManagementPage from '../pages/GuestManagementPage'
import IndividualAccessPage from '../pages/IndividualAccessPage'
import AttendancePage from '../pages/AttendancePage'
import LeaveRequestPage from '../pages/LeaveRequestPage'
import LeaveApprovalPage from '../pages/LeaveApprovalPage'
import DepartmentAuthorizationPage from '../pages/DepartmentAuthorizationPage'
import DepartmentAuthorizationApprovalPage from '../pages/DepartmentAuthorizationApprovalPage'
import CreateSuperAdminPage from '../pages/CreateSuperAdminPage'
import { getStoredRole, type UserRole } from '../services/api'

// HR requests extra departments here; Admin approves them and sees the active ones.
function DepartmentAuthorizations() {
  return getStoredRole() === 'admin' ? (
    <DepartmentAuthorizationApprovalPage />
  ) : (
    <DepartmentAuthorizationPage />
  )
}

export interface AppRoute {
  path: string
  element: ReactNode
  roles: UserRole[]
}

// Each route specifies which roles are allowed to open it
export const mainRoutes: AppRoute[] = [
  // Everyone
  {
    path: '/dashboard',
    element: <RoleDashboard />,
    roles: ['superadmin', 'admin', 'hr', 'techadmin', 'employee'],
  },
  {
    path: '/profile',
    element: <MyProfilePage />,
    roles: ['superadmin', 'admin', 'hr', 'techadmin', 'employee'],
  },

  // Super Admin routes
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
  {
    path: '/super-admin/create',
    element: <CreateSuperAdminPage />,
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
    element: <DepartmentsPage initialTab="approvals" />,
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
    element: <EmployeesPage initialTab="approvals" />,
    roles: ['admin'],
  },

  {
    path: '/employees/edits',
    element: <EmployeesPage initialTab="edits" />,
    roles: ['admin', 'hr'],
  },
  { path: '/my-requests', element: <MyRequestsPage />, roles: ['hr'] },

  // Shift Management routes
  {
    path: '/shifts',
    element: <ShiftPage />,
    roles: ['hr', 'admin'],
  },
  {
    path: '/shifts/assign',
    element: <AssignShiftPage />,
    roles: ['hr'],
  },
  {
    path: '/shifts/approval',
    element: <ShiftPage initialTab="shift-approvals" />,
    roles: ['admin'],
  },
  {
    path: '/shifts/assignments/approval',
    element: <ShiftPage initialTab="assignment-approvals" />,
    roles: ['admin'],
  },

  // Holiday Management routes
  {
    path: '/holidays',
    element: <HolidaysPage />,
    roles: ['hr', 'admin'],
  },
  {
    path: '/holidays/approval',
    element: <HolidaysPage initialTab="approvals" />,
    roles: ['admin'],
  },

  // Account Security (all authenticated roles)
  {
    path: '/change-password',
    element: <ChangePasswordPage />,
    roles: ['superadmin', 'admin', 'hr', 'techadmin', 'employee'],
  },

  // Guest Management
  {
    path: '/guests',
    element: <GuestManagementPage />,
    roles: ['admin', 'hr', 'techadmin', 'employee'],
  },
  {
    path: '/guests/approval',
    element: <GuestManagementPage initialTab="approvals" />,
    roles: ['admin'],
  },

  // Tech Admin routes
  {
    path: '/tech-admin/access-points',
    element: <AccessPointsPage />,
    roles: ['techadmin', 'admin'],
  },
  {
    path: '/access-points/approval',
    element: <AccessPointsPage initialTab="approvals" />,
    roles: ['admin'],
  },
  {
    path: '/tech-admin/camera-pairing',
    element: <CameraPairingPage />,
    roles: ['techadmin'],
  },
  {
    path: '/tech-admin/camera-devices',
    element: <CameraPairingPage initialTab="history" />,
    roles: ['techadmin'],
  },

  {
    path: '/tech-admin/department-routes',
    element: <DepartmentRoutesPage />,
    roles: ['techadmin'],
  },
  {
    path: '/routes/approval',
    element: <AccessRoutesOverviewPage initialTab="approvals" />,
    roles: ['admin'],
  },

  {
    path: '/tech-admin/access-point-assignments',
    element: <AccessPointAssignmentsPage />,
    roles: ['techadmin'],
  },
  {
    path: '/tech-admin/individual-access',
    element: <IndividualAccessPage />,
    roles: ['techadmin'],
  },
  {
    path: '/access-routes/overview',
    element: <AccessRoutesOverviewPage />,
    roles: ['admin', 'techadmin'],
  },
  {
    path: '/attendance',
    element: <AttendancePage />,
    roles: ['admin', 'hr', 'techadmin', 'employee'],
  },
  {
    path: '/leave-requests',
    element: <LeaveRequestPage />,
    roles: ['employee'],
  },
  {
    path: '/leave-approvals',
    element: <LeaveApprovalPage />,
    roles: ['admin'],
  },
  {
    path: '/department-authorizations',
    element: <DepartmentAuthorizations />,
    roles: ['hr', 'admin'],
  },

]

