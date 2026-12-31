import type { SVGProps } from 'react'

export function DwarpalEmblem(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      {/* Outer shield */}
      <path
        d="M20 5.5L8.5 9.8V19.4C8.5 26.8 13.4 32.8 20 35C26.6 32.8 31.5 26.8 31.5 19.4V9.8L20 5.5Z"
        stroke="#B9F5D8"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Gate arch */}
      <path
        d="M14.5 27.2V19.2C14.5 16.16 16.96 13.7 20 13.7C23.04 13.7 25.5 16.16 25.5 19.2V27.2"
        stroke="#B9F5D8"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Inner guardian / keyhole arch */}
      <circle cx="20" cy="19.2" r="1.8" fill="#B9F5D8" />
      <path
        d="M17.8 27.2V23.2C17.8 21.98 18.78 21 20 21C21.22 21 22.2 21.98 22.2 23.2V27.2"
        stroke="#B9F5D8"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  )
}

interface DwarpalNavBrandProps {
  className?: string
}

export function DwarpalNavBrand({ className = '' }: DwarpalNavBrandProps) {
  return (
    <div
      className={`flex h-16 shrink-0 items-center gap-2.5 bg-[#055e3c] px-3.5 sm:w-64 sm:gap-3 sm:px-5 ${className}`}
    >
      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/12 sm:h-9 sm:w-9">
        <DwarpalEmblem className="h-5 w-5" />
      </div>
      <span className="text-sm font-bold tracking-wider text-white sm:text-[15px]">
        DWARPAL
      </span>
    </div>
  )
}

export function DwarpalBrandPanel() {
  return (
    <div className="dwarpal-grid-bg relative flex flex-col items-center justify-center px-8 py-12 md:py-16 text-center select-none overflow-hidden">
      <img
        src="/tech-bg.gif"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover opacity-55 mix-blend-screen pointer-events-none"
      />
      <div
        className="dwarpal-grid-overlay absolute inset-0 pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col items-center rounded-3xl px-8 py-6 bg-[#023622]/40 backdrop-blur-[2px]">
        <div className="w-[70px] h-[70px] rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs shadow-[0_12px_28px_rgba(0,0,0,0.22)] flex items-center justify-center">
          <DwarpalEmblem className="w-10 h-10" />
        </div>

        <h1 className="mt-5 text-[30px] sm:text-[32px] font-bold tracking-tight text-white leading-tight">
          Dwarpal
        </h1>
        <p className="mt-2 text-sm font-normal text-emerald-100/80 tracking-wide">
          Access Management System
        </p>
      </div>
    </div>
  )
}
