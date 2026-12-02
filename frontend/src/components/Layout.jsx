import { useState } from "react"
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom"
import { Heart, LayoutDashboard, LogOut, Menu, Search, X } from "lucide-react"
import { useAuth } from "../context/AuthContext"
import Logo from "./Logo"
import SearchBar from "./SearchBar"

const navLinkClass = ({ isActive }) =>
  `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
    isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
  }`

function Navigation({ onNavigate }) {
  const { user } = useAuth()
  return (
    <>
      <NavLink to="/favorites" className={navLinkClass} onClick={onNavigate}>
        <Heart className="h-4 w-4" /> Favorites
      </NavLink>
      {user?.isSuperuser && (
        <NavLink to="/dashboard" className={navLinkClass} onClick={onNavigate}>
          <LayoutDashboard className="h-4 w-4" /> Dashboard
        </NavLink>
      )}
    </>
  )
}

function AccountActions({ onNavigate }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  if (!user) {
    return (
      <>
        <Link to="/login" className="btn-ghost" onClick={onNavigate}>
          Sign in
        </Link>
        <Link to="/register" className="btn-primary" onClick={onNavigate}>
          Create account
        </Link>
      </>
    )
  }

  const signOut = () => {
    logout()
    onNavigate?.()
    navigate("/")
  }

  return (
    <>
      <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-purple-500 text-xs font-bold uppercase text-white">
          {user.username.slice(0, 2)}
        </span>
        {user.username}
      </span>
      <button onClick={signOut} className="btn-ghost" title="Sign out">
        <LogOut className="h-4 w-4" />
        <span className="md:sr-only">Sign out</span>
      </button>
    </>
  )
}

function Header() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const showSearch = pathname !== "/" && pathname !== "/search"
  const close = () => setOpen(false)

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-lg">
      <div className="container-page flex h-16 items-center gap-4">
        <Logo />

        {showSearch && (
          <div className="hidden max-w-md flex-1 lg:block">
            <SearchBar size="sm" key={pathname} />
          </div>
        )}

        <nav className="ml-auto hidden items-center gap-1 md:flex">
          <Navigation />
          <div className="mx-2 h-6 w-px bg-slate-200" />
          <AccountActions />
        </nav>

        <button
          className="btn-ghost ml-auto px-2 md:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="animate-fade-in border-t border-slate-200 bg-white md:hidden">
          <div className="container-page flex flex-col gap-2 py-4">
            {showSearch && <SearchBar size="sm" />}
            <Navigation onNavigate={close} />
            <div className="my-1 h-px bg-slate-200" />
            <div className="flex flex-wrap items-center gap-2">
              <AccountActions onNavigate={close} />
            </div>
          </div>
        </div>
      )}
    </header>
  )
}

function Footer() {
  return (
    <footer className="mt-24 border-t border-slate-200 bg-white">
      <div className="container-page flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
        <div className="max-w-sm space-y-2">
          <Logo />
          <p className="text-sm text-slate-500">
            Real-time price comparison across Amazon, LDLC, Materiel.net and Alternate.
          </p>
        </div>
        <div className="flex flex-col gap-1 text-sm text-slate-500 md:text-right">
          <Link to="/search?q=ssd" className="inline-flex items-center gap-1.5 hover:text-brand-600 md:justify-end">
            <Search className="h-4 w-4" /> Start comparing
          </Link>
          <p>Built with Django, React and Ollama.</p>
          <p>&copy; {new Date().getFullYear()} PriceHawk. Prices are indicative.</p>
        </div>
      </div>
    </footer>
  )
}

export default function Layout({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}
