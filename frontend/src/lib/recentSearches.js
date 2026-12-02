const KEY = "recent_searches"
const MAX_ITEMS = 6

export function getRecentSearches() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? []
  } catch {
    return []
  }
}

export function addRecentSearch(query) {
  const value = query.trim()
  if (!value) return
  const others = getRecentSearches().filter((item) => item.toLowerCase() !== value.toLowerCase())
  localStorage.setItem(KEY, JSON.stringify([value, ...others].slice(0, MAX_ITEMS)))
}

export function clearRecentSearches() {
  localStorage.removeItem(KEY)
}
