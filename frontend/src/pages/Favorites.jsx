import { useCallback, useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { CalendarDays, Heart, PiggyBank, RefreshCw, Search, Trash2, TrendingDown } from "lucide-react"
import { api, errorMessage } from "../api"
import { Alert, EmptyState, ProductGridSkeleton, Spinner } from "../components/Feedback"
import Layout from "../components/Layout"
import PriceHistoryModal from "../components/PriceHistoryModal"
import ProductCard from "../components/ProductCard"
import { useToast } from "../context/ToastContext"
import { formatDate, formatPrice } from "../lib/format"

function SummaryCard({ icon: Icon, label, value, tone }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className={`grid h-12 w-12 place-items-center rounded-xl ${tone}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-extrabold text-slate-900">{value}</p>
      </div>
    </div>
  )
}

export default function Favorites() {
  const [favorites, setFavorites] = useState(null)
  const [error, setError] = useState("")
  const [refreshing, setRefreshing] = useState(false)
  const [historyProduct, setHistoryProduct] = useState(null)
  const toast = useToast()

  const load = useCallback(async () => {
    try {
      setFavorites(await api.favorites())
      setError("")
    } catch (err) {
      setError(errorMessage(err))
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const remove = async (product) => {
    const previous = favorites
    setFavorites((current) => current.filter((favorite) => favorite.product.id !== product.id))
    try {
      await api.removeFavorite(product.id)
      toast.success("Removed from your favorites.")
    } catch (err) {
      setFavorites(previous)
      toast.error(errorMessage(err))
    }
  }

  const refreshPrices = async () => {
    setRefreshing(true)
    try {
      const summary = await api.refreshFavoritePrices()
      await load()
      const parts = [`${summary.checked} checked`, `${summary.updated} updated`]
      if (summary.failed) parts.push(`${summary.failed} unreachable`)
      toast.success(`Prices refreshed: ${parts.join(", ")}.`)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setRefreshing(false)
    }
  }

  const stats = useMemo(() => {
    const drops = (favorites ?? []).filter(
      (favorite) => favorite.previous_price && favorite.product.price < favorite.previous_price,
    )
    return {
      drops: drops.length,
      savings: drops.reduce((sum, favorite) => sum + (favorite.previous_price - favorite.product.price), 0),
    }
  }, [favorites])

  return (
    <Layout>
      <div className="container-page mt-10 space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-brand-600">Your watchlist</p>
            <h1 className="section-title mt-1">Favorites</h1>
          </div>
          <button onClick={refreshPrices} disabled={refreshing || !favorites?.length} className="btn-primary">
            {refreshing ? <Spinner className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
            {refreshing ? "Checking stores..." : "Refresh prices"}
          </button>
        </div>

        {error && <Alert>{error}</Alert>}

        {!favorites && !error ? (
          <ProductGridSkeleton count={4} />
        ) : favorites?.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="No favorites yet"
            description="Tap the heart on any product to follow its price and get its history here."
            action={
              <Link to="/" className="btn-primary">
                <Search className="h-4 w-4" /> Discover products
              </Link>
            }
          />
        ) : (
          favorites && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <SummaryCard icon={Heart} label="Products tracked" value={favorites.length} tone="bg-rose-50 text-rose-600" />
                <SummaryCard
                  icon={TrendingDown}
                  label="Price drops"
                  value={stats.drops}
                  tone="bg-emerald-50 text-emerald-600"
                />
                <SummaryCard
                  icon={PiggyBank}
                  label="Total savings"
                  value={formatPrice(stats.savings)}
                  tone="bg-brand-50 text-brand-600"
                />
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {favorites.map((favorite) => (
                  <ProductCard
                    key={favorite.id}
                    product={favorite.product}
                    previousPrice={favorite.previous_price}
                    isFavorite
                    onToggleFavorite={remove}
                    onShowHistory={setHistoryProduct}
                    footer={
                      <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5" /> Price from {formatDate(favorite.product.date)}
                        </span>
                        <button
                          onClick={() => remove(favorite.product)}
                          className="inline-flex items-center gap-1 font-semibold text-rose-500 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      </div>
                    }
                  />
                ))}
              </div>
            </>
          )
        )}
      </div>

      <PriceHistoryModal product={historyProduct} onClose={() => setHistoryProduct(null)} />
    </Layout>
  )
}
