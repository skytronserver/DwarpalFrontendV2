import { NavLink } from 'react-router-dom'
import {
  Building2,
  Camera,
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
  section: 'Menu' | 'Create New'
  roles: UserRole[]
}

const menuItems: MenuItem[] = [
  // Super Admin links
  {
    label: 'Dashboard',
    path: '/dashboard',
    icon: LayoutDashboard,
    section: 'Menu',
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
    section: 'Menu',
    roles: ['hr', 'admin'],
  },

  {
    label: 'Setup Approval',
    path: '/departments/approval',
    icon: CheckCircle2,
    section: 'Menu',
    roles: ['admin'],
  },

  // Employee links
  {
    label: 'Employees',
    path: '/employees',
    icon: Users,
    section: 'Menu',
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
    section: 'Menu',
    roles: ['admin'],
  },
  // Shift links
  {
    label: 'Shifts',
    path: '/shifts',
    icon: Clock,
    section: 'Menu',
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
    section: 'Menu',
    roles: ['admin'],
  },
  {
    label: 'Assignment Approval',
    path: '/shifts/assignments/approval',
    icon: UserCheck,
    section: 'Menu',
    roles: ['admin'],
  },

  // Holiday links
  {
    label: 'Holidays',
    path: '/holidays',
    icon: CalendarDays,
    section: 'Menu',
    roles: ['hr', 'admin'],
  },
  {
    label: 'Holiday Approval',
    path: '/holidays/approval',
    icon: CheckCircle2,
    section: 'Menu',
    roles: ['admin'],
  },

  // Tech Admin links
  {
    label: 'Access Points',
    path: '/tech-admin/access-points',
    icon: ShieldCheck,
    section: 'Menu',
    roles: ['techadmin'],
  },
  {
    label: 'Camera Pairing',
    path: '/tech-admin/camera-pairing',
    icon: Camera,
    section: 'Menu',
    roles: ['techadmin'],
  },

  {
    label: 'Department Routes',
    path: '/tech-admin/department-routes',
    icon: Route,
    section: 'Menu',
    roles: ['techadmin'],
  },
  {
    label: 'Route Approval',
    path: '/routes/approval',
    icon: Route,
    section: 'Menu',
    roles: ['admin'],
  },

  {
    label: 'Assign Access Points',
    path: '/tech-admin/access-point-assignments',
    icon: UserCheck,
    section: 'Menu',
    roles: ['techadmin'],
  },
  {
    label: 'Access Routes Overview',
    path: '/access-routes/overview',
    icon: Users,
    section: 'Menu',
    roles: ['admin', 'techadmin', 'hr'],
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
  const menuSection = visibleItems.filter((item) => item.section === 'Menu')
  const actionSection = visibleItems.filter(
    (item) => item.section === 'Create New'
  )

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
          {menuSection.length > 0 && (
            <div className="space-y-1">
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af]">
                Menu
              </p>

              {menuSection.map(({ label, path, icon: Icon }) => (
                <NavLink
                  key={path}
                  to={path}
                  end
                  onClick={onCloseMobile}
                  className={navLinkClass}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          )}

          {actionSection.length > 0 && (
            <div className="space-y-1">
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af]">
                Create New
              </p>

              {actionSection.map(({ label, path, icon: Icon }) => (
                <NavLink
                  key={path}
                  to={path}
                  onClick={onCloseMobile}
                  className={navLinkClass}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          )}
        </nav>
      </aside>
    </>
  )
}
