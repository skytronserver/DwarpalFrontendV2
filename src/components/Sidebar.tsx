import { NavLink } from 'react-router-dom'
import {
  Building2,
  Camera,
  ClipboardCheck,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  PlusCircle,
  Route,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  Video,
  CalendarOff,
} from 'lucide-react'
import { getStoredRole, type UserRole } from '../services/api'
import { DwarpalEmblem } from './DwarpalLogo'

interface SidebarProps {
  desktopOpen: boolean
  mobileOpen: boolean
  onCloseMobile: () => void
}

interface MenuItem {
  label: string
  path: string
  icon: typeof LayoutDashboard
  section: 'Overview' | 'Management' | 'Approvals' | 'Create New'
  roles: UserRole[]
}

const menuItems: MenuItem[] = [
  // Super Admin links
  {
    label: 'Dashboard',
    path: '/dashboard',
    icon: LayoutDashboard,
    section: 'Overview',
    roles: ['superadmin'],
  },
  {
    label: 'Create Organization',
    path: '/organizations/create',
    icon: PlusCircle,
    section: 'Create New',
    roles: ['superadmin'],
  },
  {
    label: 'Create Org Admin',
    path: '/admins/create',
    icon: UserPlus,
    section: 'Create New',
    roles: ['superadmin'],
  },
  {
    label: 'Create Super Admin',
    path: '/super-admin/create',
    icon: ShieldCheck,
    section: 'Create New',
    roles: ['superadmin'],
  },

  // Organization Admin links
  {
    label: 'Create HR',
    path: '/hr/create',
    icon: Users,
    section: 'Create New',
    roles: ['admin'],
  },
  {
    label: 'Create Tech Admin',
    path: '/tech-admin/create',
    icon: ShieldCheck,
    section: 'Create New',
    roles: ['admin'],
  },

  // HR & Admin Department link
  {
    label: 'Departments',
    path: '/departments',
    icon: Building2,
    section: 'Management',
    roles: ['hr', 'admin'],
  },

  {
    label: 'Setup Approval',
    path: '/departments/approval',
    icon: CheckCircle2,
    section: 'Approvals',
    roles: ['admin'],
  },

  // Employee links
  {
    label: 'Employees',
    path: '/employees',
    icon: Users,
    section: 'Management',
    roles: ['hr', 'admin'],
  },
  {
    label: 'Create Employee',
    path: '/employees/create',
    icon: UserPlus,
    section: 'Create New',
    roles: ['hr'],
  },
  {
    label: 'Employee Approval',
    path: '/employees/approval',
    icon: UserCheck,
    section: 'Approvals',
    roles: ['admin'],
  },
  // Shift links
  {
    label: 'Shifts',
    path: '/shifts',
    icon: Clock,
    section: 'Management',
    roles: ['hr', 'admin'],
  },
  {
    label: 'Assign Shift',
    path: '/shifts/assign',
    icon: CalendarCheck,
    section: 'Create New',
    roles: ['hr'],
  },
  {
    label: 'Shift Approval',
    path: '/shifts/approval',
    icon: CheckCircle2,
    section: 'Approvals',
    roles: ['admin'],
  },
  {
    label: 'Assignment Approval',
    path: '/shifts/assignments/approval',
    icon: UserCheck,
    section: 'Approvals',
    roles: ['admin'],
  },

  // Holiday links
  {
    label: 'Holidays',
    path: '/holidays',
    icon: CalendarDays,
    section: 'Management',
    roles: ['hr', 'admin'],
  },
  {
    label: 'Holiday Approval',
    path: '/holidays/approval',
    icon: CheckCircle2,
    section: 'Approvals',
    roles: ['admin'],
  },
  {
    label: 'Guests',
    path: '/guests',
    icon: Users,
    section: 'Management',
    roles: ['employee'],
  },
  {
    label: 'Guest Approvals',
    path: '/guests/approval',
    icon: UserCheck,
    section: 'Approvals',
    roles: ['admin'],
  },

  // Tech Admin links
  {
    label: 'Access Points',
    path: '/tech-admin/access-points',
    icon: ShieldCheck,
    section: 'Management',
    roles: ['techadmin'],
  },
  {
    label: 'Camera Pairing',
    path: '/tech-admin/camera-pairing',
    icon: Camera,
    section: 'Management',
    roles: ['techadmin'],
  },
  {
    label: 'Camera Devices',
    path: '/tech-admin/camera-devices',
    icon: Video,
    section: 'Management',
    roles: ['techadmin'],
  },

  {
    label: 'Department Routes',
    path: '/tech-admin/department-routes',
    icon: Route,
    section: 'Management',
    roles: ['techadmin'],
  },
  {
    label: 'Route Approval',
    path: '/routes/approval',
    icon: Route,
    section: 'Approvals',
    roles: ['admin'],
  },

  {
    label: 'Individual Access',
    path: '/tech-admin/individual-access',
    icon: ShieldCheck,
    section: 'Management',
    roles: ['techadmin'],
  },
  {
    label: 'Access Routes Overview',
    path: '/access-routes/overview',
    icon: Users,
    section: 'Management',
    roles: ['admin', 'techadmin'],
  },
  {
    label: 'Attendance',
    path: '/attendance',
    icon: ClipboardCheck,
    section: 'Management',
    roles: ['admin', 'hr', 'employee'],
  },
  {
    label: 'Leave Management',
    path: '/leave-requests',
    icon: CalendarOff,
    section: 'Management',
    roles: ['employee'],
  },
  {
    label: 'Leave Approvals',
    path: '/leave-approvals',
    icon: CalendarOff,
    section: 'Approvals',
    roles: ['admin'],
  },
  {
    label: 'Department Authorization',
    path: '/department-authorizations',
    icon: Building2,
    section: 'Management',
    roles: ['hr'],
  },
  {
    label: 'Dept. Authorization Approval',
    path: '/department-authorizations/approval',
    icon: Building2,
    section: 'Approvals',
    roles: ['admin'],
  },

]

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${isActive
    ? 'bg-[#e9f7f0] font-semibold text-[#058c59]'
    : 'text-[#4b5563] hover:bg-slate-50 hover:text-[#111827]'
  }`

export default function Sidebar({
  desktopOpen,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const role = getStoredRole()
  const visibleItems = menuItems.filter((item) => item.roles.includes(role))
  const sections: Array<{
    name: 'Overview' | 'Management' | 'Approvals' | 'Create New'
    label: string
  }> = [
    { name: 'Create New', label: 'Create New' },
    { name: 'Overview', label: 'Overview' },
    { name: 'Management', label: 'Management' },
    { name: 'Approvals', label: 'Approvals' },
  ]

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-screen w-64 shrink-0 flex-col border-r border-[#e5e7eb] bg-white transition-all duration-200 lg:static ${mobileOpen ? 'translate-x-0' : '-translate-x-full'
          } ${desktopOpen ? 'lg:translate-x-0' : 'lg:hidden'}`}
      >
        <div className="flex h-16 shrink-0 items-center gap-3 bg-[#055e3c] px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/12">
            <DwarpalEmblem className="h-5 w-5" />
          </div>
          <span className="text-[15px] font-bold tracking-wider text-white">
            DWARPAL
          </span>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          {sections.map(({ name, label }) => {
            const sectionItems = visibleItems.filter((item) => item.section === name)
            if (sectionItems.length === 0) return null

            return (
              <div key={name} className="space-y-1">
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af]">
                  {label}
                </p>
                {sectionItems.map(({ label: itemLabel, path, icon: Icon }) => (
                  <NavLink
                    key={path}
                    to={path}
                    end
                    onClick={onCloseMobile}
                    className={navLinkClass}
                  >
                    <Icon size={18} />
                    <span>{itemLabel}</span>
                  </NavLink>
                ))}
              </div>
            )
          })}
        </nav>
      </aside>
    </>
  )
}
