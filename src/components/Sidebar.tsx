import { NavLink } from 'react-router-dom'
import {
  Building2,
  LayoutDashboard,
  PlusCircle,
  UserPlus,
} from 'lucide-react'
import { DwarpalEmblem } from './DwarpalLogo'

interface SidebarProps {
  desktopOpen: boolean
  mobileOpen: boolean
  onCloseMobile: () => void
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-[#e9f7f0] font-semibold text-[#058c59]'
      : 'text-[#4b5563] hover:bg-slate-50 hover:text-[#111827]'
  }`

export default function Sidebar({
  desktopOpen,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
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
        className={`fixed inset-y-0 left-0 z-40 flex h-screen w-64 shrink-0 flex-col border-r border-[#e5e7eb] bg-white transition-all duration-200 lg:static ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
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
          <div className="space-y-1">
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af]">
              Menu
            </p>

            <NavLink to="/dashboard" onClick={onCloseMobile} className={navLinkClass}>
              <LayoutDashboard size={18} />
              <span>Dashboard</span>
            </NavLink>

            <NavLink
              to="/organizations"
              end
              onClick={onCloseMobile}
              className={navLinkClass}
            >
              <Building2 size={18} />
              <span>Organizations</span>
            </NavLink>
          </div>

          <div className="space-y-1">
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af]">
              Quick Actions
            </p>

            <NavLink
              to="/organizations/create"
              onClick={onCloseMobile}
              className={navLinkClass}
            >
              <PlusCircle size={18} />
              <span>Create Organization</span>
            </NavLink>

            <NavLink
              to="/admins/create"
              onClick={onCloseMobile}
              className={navLinkClass}
            >
              <UserPlus size={18} />
              <span>Create Org Admin</span>
            </NavLink>
          </div>
        </nav>
      </aside>
    </>
  )
}
