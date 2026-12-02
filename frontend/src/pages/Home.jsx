import { useCallback, useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { Clock, Flame, LineChart, RefreshCw, Sparkles, Store, X } from "lucide-react"
import { api, errorMessage } from "../api"
import AiAssistant from "../components/AiAssistant"
import { Alert, EmptyState, ProductGridSkeleton } from "../components/Feedback"
import Layout from "../components/Layout"
import PriceHistoryModal from "../components/PriceHistoryModal"
import ProductCard from "../components/ProductCard"
import SearchBar from "../components/SearchBar"
import { useFavorites } from "../hooks/useFavorites"
import { clearRecentSearches, getRecentSearches } from "../lib/recentSearches"
import { STORES } from "../lib/stores"

const POPULAR = ["RTX 5070", "MacBook Air", "PS5", "SSD 2 To", "Ryzen 7", "iPhone 16"]

const FEATURES = [
  {
    icon: Store,
    title: "Four stores, one search",
    text: "Offers are scraped live from Amazon, LDLC, Materiel.net and Alternate, in parallel.",
  },
  {
    icon: LineChart,
    title: "Price history",
    text: "Every scrape is stored, so you can see how a price evolved before you buy.",
  },
  {
    icon: Sparkles,
    title: "AI advisor",
    text: "A local LLM suggests products that match your needs and summarizes their specs.",
  },
]

function QueryChip({ query, icon: Icon }) {
  return (
    <Link
      to={`/search?q=${encodeURIComponent(query)}`}
      className="chip border-white/10 bg-white/5 text-slate-200 hover:border-white/30 hover:bg-white/10"
    >
      <Icon className="h-3.5 w-3.5 text-slate-400" />
      {query}
    </Link>
  )
}

function Hero() {
  const [recent, setRecent] = useState(getRecentSearches)

  return (
    <section className="relative isolate overflow-hidden bg-slate-950 pb-28 pt-20 sm:pt-28">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-0 h-[36rem] w-[60rem] -translate-x-1/2 rounded-full bg-gradient-to-br from-brand-600/40 via-purple-600/25 to-transparent blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
          }}
        />
      </div>

      <div className="container-page text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-semibold text-brand-200">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          Live prices from 4 French tech stores
        </span>
        <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
          Find the best price on tech,{" "}
          <span className="bg-gradient-to-r from-brand-300 via-purple-300 to-pink-300 bg-clip-text text-transparent">
            before you buy.
          </span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-400">
          PriceHawk scrapes the main retailers in real time, tracks price history and helps you pick the right
          product with a local AI advisor.
        </p>

        <div className="mx-auto mt-10 max-w-2xl">
          <SearchBar autoFocus />
        </div>

        <div className="mx-auto mt-6 flex max-w-2xl flex-wrap items-center justify-center gap-2">
          {recent.length > 0 ? (
            <>
              {recent.map((query) => (
                <QueryChip key={query} query={query} icon={Clock} />
              ))}
              <button
                onClick={() => {
                  clearRecentSearches()
                  setRecent([])
                }}
                className="chip border-transparent text-slate-500 hover:text-slate-300"
                aria-label="Clear recent searches"
              >
                <X className="h-3.5 w-3.5" /> Clear
              </button>
            </>
          ) : (
            POPULAR.map((query) => <QueryChip key={query} query={query} icon={Flame} />)
          )}
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-center gap-3">
          {STORES.map((store) => (
            <span
              key={store.key}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-lg shadow-black/20"
            >
              <img src={store.logo} alt="" className="h-5 w-5 object-contain" />
              {store.name}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

function BestSellers() {
  const [products, setProducts] = useState(null)
  const [error, setError] = useState("")
  const [activeStore, setActiveStore] = useState("all")
  const [historyProduct, setHistoryProduct] = useState(null)
  const { isFavorite, toggle } = useFavorites()

  const load = useCallback(() => {
    setError("")
    setProducts(null)
    api
      .bestSellers()
      .then(setProducts)
      .catch((err) => setError(errorMessage(err)))
  }, [])

  useEffect(load, [load])

  const visible = useMemo(() => {
    if (!products) return []
    if (activeStore !== "all") return products[activeStore] ?? []
    // Interleave stores so the "All" tab mixes them.
    const columns = STORES.map((store) => products[store.key] ?? [])
    const longest = Math.max(0, ...columns.map((column) => column.length))
    return Array.from({ length: longest }, (_, index) => columns.map((column) => column[index])).flat().filter(Boolean)
  }, [products, activeStore])

  const tabs = [{ key: "all", name: "All stores" }, ...STORES]

  return (
    <section className="container-page mt-20">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-brand-600">Trending today</p>
          <h2 className="section-title mt-1">Best sellers</h2>
        </div>
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveStore(tab.key)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                activeStore === tab.key ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {tab.logo && <img src={tab.logo} alt="" className="h-4 w-4 object-contain" />}
              {tab.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8">
        {error ? (
          <Alert>
            {error}{" "}
            <button onClick={load} className="ml-1 inline-flex items-center gap-1 font-semibold underline">
              <RefreshCw className="h-3.5 w-3.5" /> Retry
            </button>
          </Alert>
        ) : !products ? (
          <>
            <p className="mb-6 text-sm text-slate-500">
              Fetching today&apos;s best sellers from every store. The first load of the day can take a little while.
            </p>
            <ProductGridSkeleton />
          </>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Store}
            title="No best sellers available"
            description="This store did not return any product today. Try another tab or come back later."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visible.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isFavorite={isFavorite(product.id)}
                onToggleFavorite={toggle}
                onShowHistory={setHistoryProduct}
              />
            ))}
          </div>
        )}
      </div>

      <PriceHistoryModal product={historyProduct} onClose={() => setHistoryProduct(null)} />
    </section>
  )
}

export default function Home() {
  return (
    <Layout>
      <Hero />

      <section className="container-page relative z-10 -mt-16">
        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-6">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-bold text-slate-900">{title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-slate-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page mt-20">
        <AiAssistant />
      </section>

      <BestSellers />
    </Layout>
  )
}
