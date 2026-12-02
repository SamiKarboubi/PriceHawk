import alternateLogo from "../assets/alternate_logo.png"
import amazonLogo from "../assets/Amazon-Logo.png"
import ldlcLogo from "../assets/ldlc_logo.png"
import materielLogo from "../assets/logo_materiel.png"

/** Metadata of the supported stores, keyed like the API responses. */
export const STORES = [
  {
    key: "amazon",
    name: "Amazon",
    logo: amazonLogo,
    color: "#f59e0b",
    badge: "bg-amber-50 text-amber-700 ring-amber-200",
  },
  {
    key: "alternate",
    name: "Alternate",
    logo: alternateLogo,
    color: "#f43f5e",
    badge: "bg-rose-50 text-rose-700 ring-rose-200",
  },
  {
    key: "ldlc",
    name: "LDLC",
    logo: ldlcLogo,
    color: "#0ea5e9",
    badge: "bg-sky-50 text-sky-700 ring-sky-200",
  },
  {
    key: "materiel",
    name: "Materiel.net",
    logo: materielLogo,
    color: "#10b981",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
]

export const STORE_BY_KEY = Object.fromEntries(STORES.map((store) => [store.key, store]))

/** Store metadata of a product, from its `site` field (e.g. "Materiel"). */
export const storeOf = (product) => STORE_BY_KEY[product?.site?.toLowerCase()] ?? STORES[0]
