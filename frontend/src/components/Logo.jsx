import { useId } from "react"
import { Link } from "react-router-dom"

export function LogoMark({ className = "h-9 w-9" }) {
  const gradientId = useId()
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="1" stopColor="#a855f7" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${gradientId})`} />
      <path
        d="M7 21.5 12.5 15l4 3.5L25 9.5"
        fill="none"
        stroke="#fff"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="25" cy="9.5" r="2.4" fill="#fff" />
    </svg>
  )
}

export default function Logo({ light = false }) {
  return (
    <Link to="/" className="group inline-flex items-center gap-2.5" aria-label="PriceHawk home">
      <LogoMark className="h-9 w-9 transition-transform group-hover:-rotate-6" />
      <span className={`text-xl font-extrabold tracking-tight ${light ? "text-white" : "text-slate-900"}`}>
        Price<span className="bg-gradient-to-r from-brand-500 to-purple-500 bg-clip-text text-transparent">Hawk</span>
      </span>
    </Link>
  )
}
