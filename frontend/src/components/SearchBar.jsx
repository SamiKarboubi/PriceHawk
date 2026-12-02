import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowRight, Search } from "lucide-react"
import { addRecentSearch } from "../lib/recentSearches"

/** Search input that navigates to the results page. */
export default function SearchBar({ initialValue = "", size = "lg", autoFocus = false }) {
  const [query, setQuery] = useState(initialValue)
  const navigate = useNavigate()
  const large = size === "lg"

  const submit = (event) => {
    event.preventDefault()
    const value = query.trim()
    if (!value) return
    addRecentSearch(value)
    navigate(`/search?q=${encodeURIComponent(value)}`)
  }

  return (
    <form
      onSubmit={submit}
      role="search"
      className={`flex w-full items-center gap-2 rounded-2xl border border-slate-200 bg-white shadow-card transition focus-within:border-brand-300 focus-within:ring-4 focus-within:ring-brand-100 ${
        large ? "p-2" : "p-1"
      }`}
    >
      <Search className={`ml-3 shrink-0 text-slate-400 ${large ? "h-5 w-5" : "h-4 w-4"}`} />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        type="search"
        aria-label="Search a product"
        placeholder="Search a product, e.g. RTX 5070, MacBook Air, SSD 2TB..."
        autoFocus={autoFocus}
        className={`min-w-0 flex-1 bg-transparent text-slate-800 outline-none placeholder:text-slate-400 ${
          large ? "py-2.5 text-base" : "py-1.5 text-sm"
        }`}
      />
      <button type="submit" className={`btn-primary ${large ? "px-5 py-3" : "px-3 py-2"}`}>
        <span className={large ? "" : "sr-only"}>Compare prices</span>
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  )
}
