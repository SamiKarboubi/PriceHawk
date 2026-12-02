const currency = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" })

export const formatPrice = (value) => (typeof value === "number" ? currency.format(value) : "-")

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""

/** Relative change in percent between two prices, or null when not comparable. */
export const percentChange = (current, previous) =>
  previous && current !== previous ? ((current - previous) / previous) * 100 : null
