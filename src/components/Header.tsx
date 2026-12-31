import { useEffect, useRef, useState } from 'react'
import { KeyRound, LogOut, Menu, Settings, User } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import {
  AUTH_TOKEN_KEY,
  USER_ROLE_KEY,
  getStoredRole,
} from '../services/api'
import { DwarpalNavBrand } from './DwarpalLogo'

interface HeaderProps {
  onToggleSidebar: () => void
}

export default function Header({ onToggleSidebar }: HeaderProps) {
  const navigate = useNavigate()
  const role = getStoredRole()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  const handleLogout = () => {
    // Clear both token and role so the next user starts fresh
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(USER_ROLE_KEY)
    navigate('/login', { replace: true })
  }

  return (
    <header className="relative z-50 flex h-16 shrink-0 items-center bg-white">
      <DwarpalNavBrand />

      <div className="flex h-full min-w-0 flex-1 items-center justify-between border-b border-[#e5e7eb] px-3 sm:px-5">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#e9f7f0] text-[#058c59] transition-colors hover:bg-[#d7f0e3] cursor-pointer"
        >
          <Menu size={18} />
        </button>

        <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label="Account menu"
          className="flex items-center gap-2 rounded-full bg-[#058c59] p-1 pr-2.5 text-white shadow-sm transition-colors hover:bg-[#04784c] cursor-pointer"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#058c59]">
            <User size={15} />
          </span>
          <Settings size={15} className="text-white/95" />
        </button>

        {menuOpen && (
          <div className="absolute right-0 z-50 mt-2.5 w-52 rounded-2xl border border-[#e5e7eb] bg-white p-2 shadow-[0_14px_34px_rgba(15,23,42,0.12)]">
            <div className="border-b border-[#f1f5f9] px-3 py-2">
              <p className="text-xs font-semibold text-[#111827]">
                {role === 'superadmin'
                  ? 'Super Admin'
                  : role === 'hr'
                    ? 'HR'
                    : role === 'techadmin'
                      ? 'Tech Admin'
                      : 'Organization Admin'}
              </p>
              <p className="mt-0.5 text-[11px] text-[#6b7280]">
                Dwarpal Portal
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false)
                navigate('/change-password')
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#374151] transition-colors hover:bg-[#e9f7f0] hover:text-[#058c59] cursor-pointer"
            >
              <KeyRound size={14} />
              <span>Change Password</span>
            </button>

            <div className="pt-1.5">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#374151] transition-colors hover:bg-red-50 hover:text-red-600 cursor-pointer"
              >
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            </div>
          </div>
        )}
        </div>
      </div>
    </header>
  )
}
