import { useEffect, useState } from "react"
import { Line } from "react-chartjs-2"
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js"
import { History } from "lucide-react"
import { api, errorMessage } from "../api"
import { formatDate, formatPrice } from "../lib/format"
import { storeOf } from "../lib/stores"
import { Alert, Spinner } from "./Feedback"
import Modal from "./Modal"
import StoreBadge from "./StoreBadge"

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip)

function Stat({ label, value, tone = "text-slate-900" }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-lg font-extrabold ${tone}`}>{value}</p>
    </div>
  )
}

function HistoryChart({ history, color }) {
  const data = {
    labels: history.map((point) => formatDate(point.date)),
    datasets: [
      {
        data: history.map((point) => point.price),
        borderColor: color,
        borderWidth: 2.5,
        pointBackgroundColor: "#fff",
        pointBorderColor: color,
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
        tension: 0.35,
        fill: true,
        backgroundColor: (context) => {
          const { ctx, chartArea } = context.chart
          if (!chartArea) return "transparent"
          const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom)
          gradient.addColorStop(0, `${color}40`)
          gradient.addColorStop(1, `${color}00`)
          return gradient
        },
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { intersect: false, mode: "index" },
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (item) => ` ${formatPrice(item.parsed.y)}` } },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: "#94a3b8" } },
      y: {
        grid: { color: "#f1f5f9" },
        border: { display: false },
        ticks: { color: "#94a3b8", callback: (value) => formatPrice(value) },
      },
    },
  }

  return (
    <div className="h-72">
      <Line data={data} options={options} />
    </div>
  )
}

/** Price history of `product`; the modal is open whenever a product is given. */
export default function PriceHistoryModal({ product, onClose }) {
  const [state, setState] = useState({ loading: true, history: [], error: "" })

  useEffect(() => {
    if (!product) return
    let active = true
    setState({ loading: true, history: [], error: "" })
    api
      .priceHistory(product.id)
      .then((res) => active && setState({ loading: false, history: res.history, error: "" }))
      .catch((error) => active && setState({ loading: false, history: [], error: errorMessage(error) }))
    return () => {
      active = false
    }
  }, [product])

  const store = storeOf(product)
  const prices = state.history.map((point) => point.price)
  const lowest = prices.length ? Math.min(...prices) : null
  const highest = prices.length ? Math.max(...prices) : null

  return (
    <Modal open={Boolean(product)} onClose={onClose} title="Price history">
      {product && (
        <>
          <div className="flex items-start gap-4 pr-10">
            <img src={product.img} alt="" className="h-16 w-16 shrink-0 rounded-xl bg-slate-50 object-contain p-1" />
            <div className="min-w-0 space-y-1.5">
              <StoreBadge store={store} />
              <h2 className="line-clamp-2 text-lg font-bold text-slate-900">{product.name}</h2>
            </div>
          </div>

          {state.loading ? (
            <div className="grid h-72 place-items-center text-brand-600">
              <Spinner className="h-8 w-8" />
            </div>
          ) : state.error ? (
            <div className="mt-6">
              <Alert>{state.error}</Alert>
            </div>
          ) : (
            <>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat label="Current" value={formatPrice(product.price)} />
                <Stat label="Lowest" value={formatPrice(lowest)} tone="text-emerald-600" />
                <Stat label="Highest" value={formatPrice(highest)} tone="text-rose-600" />
                <Stat label="Data points" value={state.history.length} />
              </div>
              <div className="mt-6">
                {state.history.length > 1 ? (
                  <HistoryChart history={state.history} color={store.color} />
                ) : (
                  <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-200 px-6 py-12 text-center">
                    <History className="mb-3 h-8 w-8 text-slate-300" />
                    <p className="font-semibold text-slate-700">Only one price recorded so far</p>
                    <p className="mt-1 max-w-sm text-sm text-slate-500">
                      Add this product to your favorites and refresh prices later to build its history.
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}
    </Modal>
  )
}
