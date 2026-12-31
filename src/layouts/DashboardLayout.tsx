import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Header from '../components/Header'
import Sidebar from '../components/Sidebar'

export default function DashboardLayout() {
  const [desktopOpen, setDesktopOpen] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleToggleSidebar = () => {
    if (window.innerWidth >= 1024) {
      setDesktopOpen((prev) => !prev)
    } else {
      setMobileOpen((prev) => !prev)
    }
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#f3f5f8]">
      <Header onToggleSidebar={handleToggleSidebar} />

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          desktopOpen={desktopOpen}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">
          <div className="flex-1">
            <Outlet />
          </div>

          <footer className="py-5 text-center text-[11px] text-[#9ca3af]">
            <p>Dwarpal Access Management System</p>
            <p className="mt-0.5">© All Rights Reserved</p>
          </footer>
        </main>
      </div>
    </div>
  )
}
