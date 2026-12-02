export default function StoreBadge({ store, className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2 py-1 text-[11px] font-bold ring-1 ${store.badge} ${className}`}
    >
      <img src={store.logo} alt="" className="h-3.5 w-3.5 object-contain" />
      {store.name}
    </span>
  )
}
