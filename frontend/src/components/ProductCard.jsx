import { useState } from "react"
import { ExternalLink, Heart, ImageOff, LineChart, TrendingDown, TrendingUp } from "lucide-react"
import { formatPrice, percentChange } from "../lib/format"
import { storeOf } from "../lib/stores"
import StoreBadge from "./StoreBadge"

function PriceTrend({ price, previousPrice }) {
  const change = percentChange(price, previousPrice)
  if (change === null) return null
  const down = change < 0
  const Icon = down ? TrendingDown : TrendingUp
  return (
    <div className="flex items-center gap-2 text-xs">
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold ${
          down ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
        }`}
      >
        <Icon className="h-3.5 w-3.5" />
        {change > 0 ? "+" : ""}
        {change.toFixed(1)}%
      </span>
      <span className="text-slate-400 line-through">{formatPrice(previousPrice)}</span>
    </div>
  )
}

/**
 * Product tile used by every listing.
 * `highlight` adds a ribbon (e.g. "Best price"), `footer` renders extra content.
 */
export default function ProductCard({
  product,
  isFavorite = false,
  onToggleFavorite,
  onShowHistory,
  previousPrice,
  highlight,
  footer,
}) {
  const [imageFailed, setImageFailed] = useState(false)
  const store = storeOf(product)

  return (
    <article
      className={`group relative flex h-full animate-fade-in flex-col overflow-hidden rounded-2xl border bg-white shadow-card transition duration-200 hover:-translate-y-1 hover:shadow-card-hover ${
        highlight ? "border-emerald-300 ring-2 ring-emerald-100" : "border-slate-200/70"
      }`}
    >
      <div className="relative flex h-52 items-center justify-center bg-gradient-to-b from-slate-50 to-white p-6 pt-12">
        {imageFailed ? (
          <ImageOff className="h-10 w-10 text-slate-300" />
        ) : (
          <img
            src={product.img}
            alt={product.name}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-contain mix-blend-multiply transition duration-300 group-hover:scale-105"
          />
        )}

        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          <StoreBadge store={store} />
          {highlight && (
            <span className="rounded-full bg-emerald-500 px-2 py-1 text-[11px] font-bold text-white shadow-sm">
              {highlight}
            </span>
          )}
        </div>

        {onToggleFavorite && (
          <button
            onClick={() => onToggleFavorite(product)}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
            className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full border bg-white shadow-sm transition hover:scale-110 ${
              isFavorite ? "border-rose-200 text-rose-500" : "border-slate-200 text-slate-400 hover:text-rose-500"
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`} />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 border-t border-slate-100 p-4">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-5 text-slate-800" title={product.name}>
          {product.name}
        </h3>

        <div className="space-y-1">
          <p className="text-2xl font-extrabold tracking-tight text-slate-900">{formatPrice(product.price)}</p>
          <PriceTrend price={product.price} previousPrice={previousPrice} />
        </div>

        <div className="mt-auto flex gap-2 pt-1">
          <a href={product.url} target="_blank" rel="noopener noreferrer" className="btn-primary flex-1 py-2">
            View deal <ExternalLink className="h-3.5 w-3.5" />
          </a>
          {onShowHistory && (
            <button
              onClick={() => onShowHistory(product)}
              className="btn-secondary px-3 py-2"
              title="Price history"
              aria-label="Show price history"
            >
              <LineChart className="h-4 w-4" />
            </button>
          )}
        </div>
        {footer}
      </div>
    </article>
  )
}
