import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { ArrowDownWideNarrow, ChevronLeft, ChevronRight, Columns3, LayoutGrid, PackageSearch, Sparkles } from "lucide-react"
import { api, errorMessage } from "../api"
import { Alert, EmptyState, ProductGridSkeleton, Spinner } from "../components/Feedback"
import Layout from "../components/Layout"
import PriceHistoryModal from "../components/PriceHistoryModal"
import ProductCard from "../components/ProductCard"
import SearchBar from "../components/SearchBar"
import { useFavorites } from "../hooks/useFavorites"
import { formatPrice } from "../lib/format"
import { STORES } from "../lib/stores"

const SORTS = {
  relevance: { label: "Relevance", compare: null },
  price_asc: { label: "Price: low to high", compare: (a, b) => a.price - b.price },
  price_desc: { label: "Price: high to low", compare: (a, b) => b.price - a.price },
}

function AiOverview({ query }) {
  const [state, setState] = useState({ loading: true, text: "", unavailable: false })

  useEffect(() => {
    let active = true
    setState({ loading: true, text: "", unavailable: false })
    api
      .describe(query)
      .then((text) => active && setState({ loading: false, text, unavailable: false }))
      .catch(() => active && setState({ loading: false, text: "", unavailable: true }))
    return () => {
      active = false
    }
  }, [query])

  if (state.unavailable) return null

  return (
    <div className="card relative overflow-hidden p-5 sm:p-6">
      <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-brand-500 to-purple-500" />
      <div className="flex items-center gap-2 text-sm font-bold text-brand-700">
        <Sparkles className="h-4 w-4" /> AI overview
      </div>
      {state.loading ? (
        <div className="mt-3 space-y-2">
          <div className="skeleton h-3.5 w-full" />
          <div className="skeleton h-3.5 w-11/12" />
          <div className="skeleton h-3.5 w-2/3" />
        </div>
      ) : (
        <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">{state.text}</p>
      )}
    </div>
  )
}

function StoreFilter({ counts, selected, onToggle }) {
  return (
    <div className="flex flex-wrap gap-2">
      {STORES.map((store) => {
        const active = selected.has(store.key)
        return (
          <button
            key={store.key}
            onClick={() => onToggle(store.key)}
            aria-pressed={active}
            className={`chip ${
              active
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-500 line-through decoration-slate-300 hover:text-slate-700"
            }`}
          >
            <img src={store.logo} alt="" className="h-3.5 w-3.5 rounded-sm bg-white object-contain" />
            {store.name}
            <span className="opacity-60">{counts[store.key] ?? 0}</span>
          </button>
        )
      })}
    </div>
  )
}

function SummaryStat({ label, value }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="text-lg font-extrabold text-slate-900">{value}</p>
    </div>
  )
}

export default function Search() {
  const [params, setParams] = useSearchParams()
  const query = (params.get("q") || "").trim()
  const page = Math.max(Number(params.get("page")) || 1, 1)
  const sort = SORTS[params.get("sort")] ? params.get("sort") : "relevance"

  const [data, setData] = useState(null)
  const [error, setError] = useState("")
  const [view, setView] = useState("grid")
  const [stores, setStores] = useState(() => new Set(STORES.map((store) => store.key)))
  const [maxPrice, setMaxPrice] = useState("")
  const [historyProduct, setHistoryProduct] = useState(null)
  const { isFavorite, toggle } = useFavorites()

  useEffect(() => {
    if (!query) return
    let active = true
    setData(null)
    setError("")
    window.scrollTo({ top: 0, behavior: "smooth" })
    api
      .search(query, page)
      .then((response) => active && setData(response))
      .catch((err) => active && setError(errorMessage(err)))
    return () => {
      active = false
    }
  }, [query, page])

  const updateParams = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    setParams(next)
  }

  const toggleStore = (key) =>
    setStores((current) => {
      const next = new Set(current)
      if (next.has(key) && next.size > 1) next.delete(key)
      else next.add(key)
      return next
    })

  // Filtering and sorting happen client side, on the current page of results.
  const { offers, byStore, counts, cheapestId } = useMemo(() => {
    const results = data?.results ?? {}
    const limit = Number(maxPrice) || Infinity
    const compare = SORTS[sort].compare
    const filter = (items) => {
      const kept = items.filter((product) => product.price <= limit)
      return compare ? [...kept].sort(compare) : kept
    }

    const grouped = Object.fromEntries(STORES.map((store) => [store.key, filter(results[store.key] ?? [])]))
    const all = STORES.filter((store) => stores.has(store.key)).flatMap((store) => grouped[store.key])
    const cheapest = all.reduce((best, product) => (!best || product.price < best.price ? product : best), null)
    return {
      offers: compare ? [...all].sort(compare) : all,
      byStore: grouped,
      counts: Object.fromEntries(STORES.map((store) => [store.key, (results[store.key] ?? []).length])),
      cheapestId: cheapest?.id,
    }
  }, [data, sort, maxPrice, stores])

  const prices = offers.map((product) => product.price)
  const average = prices.length ? prices.reduce((sum, price) => sum + price, 0) / prices.length : null

  const card = (product) => (
    <ProductCard
      key={product.id}
      product={product}
      highlight={product.id === cheapestId && offers.length > 1 ? "Best price" : undefined}
      isFavorite={isFavorite(product.id)}
      onToggleFavorite={toggle}
      onShowHistory={setHistoryProduct}
    />
  )

  return (
    <Layout>
      <div className="border-b border-slate-200 bg-white">
        <div className="container-page py-8">
          <div className="max-w-3xl">
            <SearchBar key={query} initialValue={query} />
          </div>
          {query && (
            <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Results for <span className="text-brand-600">&ldquo;{query}&rdquo;</span>
            </h1>
          )}
        </div>
      </div>

      <div className="container-page mt-8 space-y-6">
        {!query ? (
          <EmptyState icon={PackageSearch} title="Search for a product" description="Type a product name above to compare prices." />
        ) : (
          <>
            <AiOverview query={query} />

            {error ? (
              <Alert>{error}</Alert>
            ) : !data ? (
              <div className="space-y-6">
                <div className="card flex items-center gap-4 p-5">
                  <Spinner className="h-6 w-6 text-brand-600" />
                  <div>
                    <p className="font-semibold text-slate-800">Scraping 4 stores in real time...</p>
                    <p className="text-sm text-slate-500">
                      The first search of the day for a product can take up to a minute. Later ones are instant.
                    </p>
                  </div>
                </div>
                <ProductGridSkeleton />
              </div>
            ) : (
              <>
                <div className="card space-y-5 p-5">
                  <div className="flex flex-wrap items-center gap-x-10 gap-y-4">
                    <SummaryStat label="Offers" value={offers.length} />
                    <SummaryStat label="Lowest" value={formatPrice(prices.length ? Math.min(...prices) : null)} />
                    <SummaryStat label="Average" value={formatPrice(average)} />
                    <div className="ml-auto flex flex-wrap items-center gap-2">
                      <label className="relative">
                        <span className="sr-only">Maximum price</span>
                        <input
                          type="number"
                          min="0"
                          inputMode="numeric"
                          value={maxPrice}
                          onChange={(event) => setMaxPrice(event.target.value)}
                          placeholder="Max price"
                          className="input w-32 py-2 pr-7"
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                          &euro;
                        </span>
                      </label>
                      <label className="relative">
                        <span className="sr-only">Sort by</span>
                        <ArrowDownWideNarrow className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <select
                          value={sort}
                          onChange={(event) => updateParams({ sort: event.target.value === "relevance" ? "" : event.target.value })}
                          className="input cursor-pointer py-2 pl-9"
                        >
                          {Object.entries(SORTS).map(([key, { label }]) => (
                            <option key={key} value={key}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="flex rounded-xl border border-slate-200 p-1">
                        {[
                          { key: "grid", icon: LayoutGrid, label: "All offers" },
                          { key: "stores", icon: Columns3, label: "By store" },
                        ].map(({ key, icon: Icon, label }) => (
                          <button
                            key={key}
                            onClick={() => setView(key)}
                            title={label}
                            aria-pressed={view === key}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                              view === key ? "bg-brand-600 text-white" : "text-slate-500 hover:bg-slate-100"
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                            <span className="hidden sm:inline">{label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <StoreFilter counts={counts} selected={stores} onToggle={toggleStore} />
                </div>

                {offers.length === 0 ? (
                  <EmptyState
                    icon={PackageSearch}
                    title="No offers match"
                    description="Try another spelling, a broader query or relax the price filter."
                  />
                ) : view === "grid" ? (
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {offers.map(card)}
                  </div>
                ) : (
                  <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
                    {STORES.filter((store) => stores.has(store.key)).map((store) => {
                      const items = byStore[store.key]
                      return (
                        <section key={store.key} className="space-y-4">
                          <header className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                            <img src={store.logo} alt="" className="h-8 w-8 object-contain" />
                            <div className="min-w-0">
                              <h2 className="font-bold text-slate-900">{store.name}</h2>
                              <p className="text-xs text-slate-500">
                                {items.length} offers
                                {items.length > 0 && ` · from ${formatPrice(Math.min(...items.map((p) => p.price)))}`}
                              </p>
                            </div>
                          </header>
                          {items.length ? (
                            items.map(card)
                          ) : (
                            <p className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-400">
                              No offer from this store.
                            </p>
                          )}
                        </section>
                      )
                    })}
                  </div>
                )}

                {(page > 1 || data.has_next) && (
                  <nav className="flex items-center justify-center gap-3 pt-4" aria-label="Pagination">
                    <button
                      onClick={() => updateParams({ page: page - 1 > 1 ? String(page - 1) : "" })}
                      disabled={page <= 1}
                      className="btn-secondary"
                    >
                      <ChevronLeft className="h-4 w-4" /> Previous
                    </button>
                    <span className="text-sm font-semibold text-slate-500">Page {page}</span>
                    <button
                      onClick={() => updateParams({ page: String(page + 1) })}
                      disabled={!data.has_next}
                      className="btn-secondary"
                    >
                      Next <ChevronRight className="h-4 w-4" />
                    </button>
                  </nav>
                )}
              </>
            )}
          </>
        )}
      </div>

      <PriceHistoryModal product={historyProduct} onClose={() => setHistoryProduct(null)} />
    </Layout>
  )
}
