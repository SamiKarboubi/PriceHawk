import { useEffect, useState } from "react"
import { Bar } from "react-chartjs-2"
import { BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Tooltip } from "chart.js"
import { CalendarClock, Heart, PackageSearch, Trophy, Users } from "lucide-react"
import { api, errorMessage } from "../api"
import { Alert, Spinner } from "../components/Feedback"
import Layout from "../components/Layout"
import StoreBadge from "../components/StoreBadge"
import { STORE_BY_KEY, STORES, storeOf } from "../lib/stores"

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend)

function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className={`grid h-12 w-12 place-items-center rounded-xl ${tone}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-extrabold text-slate-900">{value.toLocaleString("en")}</p>
      </div>
    </div>
  )
}

function StoreChart({ perSite }) {
  const stores = STORES.filter((store) => perSite[store.key])
  const data = {
    labels: stores.map((store) => store.name),
    datasets: [
      {
        label: "Products scraped",
        data: stores.map((store) => perSite[store.key].products),
        backgroundColor: stores.map((store) => STORE_BY_KEY[store.key].color),
        borderRadius: 8,
        yAxisID: "products",
      },
      {
        label: "Favorites",
        data: stores.map((store) => perSite[store.key].favorites),
        backgroundColor: "#cbd5e1",
        borderRadius: 8,
        yAxisID: "favorites",
      },
    ],
  }
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: "bottom", labels: { usePointStyle: true } } },
    scales: {
      x: { grid: { display: false } },
      products: { position: "left", grid: { color: "#f1f5f9" }, border: { display: false } },
      favorites: { position: "right", grid: { display: false }, border: { display: false }, ticks: { precision: 0 } },
    },
  }
  return (
    <div className="h-80">
      <Bar data={data} options={options} />
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState("")

  useEffect(() => {
    api
      .adminStats()
      .then(setStats)
      .catch((err) => setError(errorMessage(err)))
  }, [])

  return (
    <Layout>
      <div className="container-page mt-10 space-y-8">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-brand-600">Administration</p>
          <h1 className="section-title mt-1">Dashboard</h1>
        </div>

        {error ? (
          <Alert>{error}</Alert>
        ) : !stats ? (
          <div className="grid h-64 place-items-center text-brand-600">
            <Spinner className="h-8 w-8" />
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard icon={PackageSearch} label="Products scraped" value={stats.total_products} tone="bg-brand-50 text-brand-600" />
              <StatCard icon={CalendarClock} label="Scraped today" value={stats.today_products} tone="bg-emerald-50 text-emerald-600" />
              <StatCard icon={Users} label="Users" value={stats.users} tone="bg-purple-50 text-purple-600" />
              <StatCard icon={Heart} label="Favorites" value={stats.favorites} tone="bg-rose-50 text-rose-600" />
            </div>

            <div className="grid gap-6 lg:grid-cols-5">
              <section className="card p-6 lg:col-span-3">
                <h2 className="text-lg font-bold text-slate-900">Activity per store</h2>
                <p className="text-sm text-slate-500">Products scraped and favorites saved, by store.</p>
                <div className="mt-6">
                  <StoreChart perSite={stats.per_site} />
                </div>
              </section>

              <section className="card p-6 lg:col-span-2">
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <Trophy className="h-5 w-5 text-amber-500" /> Most saved products
                </h2>
                {stats.top_favorites.length === 0 ? (
                  <p className="mt-6 text-sm text-slate-500">No favorite saved yet.</p>
                ) : (
                  <ol className="mt-4 divide-y divide-slate-100">
                    {stats.top_favorites.map((item, index) => (
                      <li key={`${item.site}-${item.name}`} className="flex items-center gap-3 py-3">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                          {index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-800" title={item.name}>
                            {item.name}
                          </p>
                          <StoreBadge store={storeOf({ site: item.site })} className="mt-1" />
                        </div>
                        <span className="inline-flex items-center gap-1 text-sm font-bold text-rose-500">
                          <Heart className="h-3.5 w-3.5 fill-current" /> {item.count}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </Layout>
  )
}
