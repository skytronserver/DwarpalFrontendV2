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
import AssignShiftPage from '../pages/AssignShiftPage'
import ShiftApprovalPage from '../pages/ShiftApprovalPage'
import ShiftAssignmentApprovalPage from '../pages/ShiftAssignmentApprovalPage'
import ShiftPage from '../pages/ShiftPage'
import HolidayApprovalPage from '../pages/HolidayApprovalPage'
import HolidaysPage from '../pages/HolidaysPage'
import ChangePasswordPage from '../pages/ChangePasswordPage'
import AccessPointsPage from '../pages/AccessPointsPage'
import DepartmentRoutesPage from '../pages/DepartmentRoutesPage'
import RouteApprovalPage from '../pages/RouteApprovalPage'
import AccessPointAssignmentsPage from '../pages/AccessPointAssignmentsPage'
import AccessRoutesOverviewPage from '../pages/AccessRoutesOverviewPage'
import CameraDevicesPage from '../pages/CameraDevicesPage'
import CameraPairingPage from '../pages/CameraPairingPage'
import GuestManagementPage from '../pages/GuestManagementPage'
import GuestApprovalPage from '../pages/GuestApprovalPage'
import IndividualAccessPage from '../pages/IndividualAccessPage'
import AttendancePage from '../pages/AttendancePage'
import LeaveRequestPage from '../pages/LeaveRequestPage'
import LeaveApprovalPage from '../pages/LeaveApprovalPage'
import DepartmentAuthorizationPage from '../pages/DepartmentAuthorizationPage'
import DepartmentAuthorizationApprovalPage from '../pages/DepartmentAuthorizationApprovalPage'
import CreateSuperAdminPage from '../pages/CreateSuperAdminPage'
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
    element: <ShiftApprovalPage />,
    roles: ['admin'],
  },
  {
    path: '/shifts/assignments/approval',
    element: <ShiftAssignmentApprovalPage />,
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
    element: <HolidayApprovalPage />,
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
    roles: ['employee'],
  },
  {
    path: '/guests/approval',
    element: <GuestApprovalPage />,
    roles: ['admin'],
  },

  // Tech Admin routes
  {
    path: '/tech-admin/access-points',
    element: <AccessPointsPage />,
    roles: ['techadmin'],
  },
  {
    path: '/tech-admin/camera-pairing',
    element: <CameraPairingPage />,
    roles: ['techadmin'],
  },
  {
    path: '/tech-admin/camera-devices',
    element: <CameraDevicesPage />,
    roles: ['techadmin'],
  },

  {
    path: '/tech-admin/department-routes',
    element: <DepartmentRoutesPage />,
    roles: ['techadmin'],
  },
  {
    path: '/routes/approval',
    element: <RouteApprovalPage />,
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
    roles: ['admin', 'hr', 'employee'],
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
    element: <DepartmentAuthorizationPage />,
    roles: ['hr'],
  },
  {
    path: '/department-authorizations/approval',
    element: <DepartmentAuthorizationApprovalPage />,
    roles: ['admin'],
  },

]

