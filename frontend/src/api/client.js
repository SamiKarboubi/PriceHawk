import axios from "axios"

// Empty by default: the API is served from the same origin (Vite proxy in
// development, Nginx in Docker). Set VITE_API_URL to call another host.
export const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "")

const ACCESS_KEY = "access_token"
const REFRESH_KEY = "refresh_token"

export const tokenStore = {
  get access() {
    return localStorage.getItem(ACCESS_KEY)
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY)
  },
  save({ access, refresh }) {
    if (access) localStorage.setItem(ACCESS_KEY, access)
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

const client = axios.create({
  baseURL: `${API_URL}/api`,
  headers: { "Content-Type": "application/json" },
})

client.interceptors.request.use((config) => {
  const token = tokenStore.access
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Concurrent 401s share a single refresh request.
let pendingRefresh = null

function refreshAccessToken() {
  pendingRefresh ??= axios
    .post(`${API_URL}/api/auth/token/refresh/`, { refresh: tokenStore.refresh })
    .then(({ data }) => {
      tokenStore.save({ access: data.access })
      return data.access
    })
    .finally(() => {
      pendingRefresh = null
    })
  return pendingRefresh
}

client.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    const isAuthCall = original?.url?.startsWith("/auth/token")
    const hadToken = Boolean(original?.headers?.Authorization)
    if (error.response?.status !== 401 || !hadToken || original._retry || isAuthCall) {
      throw error
    }
    original._retry = true

    if (tokenStore.refresh) {
      try {
        const access = await refreshAccessToken()
        original.headers.Authorization = `Bearer ${access}`
        return client(original)
      } catch {
        // The refresh token expired as well: fall through and sign out.
      }
    }

    // Drop the stale credentials and replay the request anonymously, so
    // public endpoints keep working after a session expired.
    tokenStore.clear()
    window.dispatchEvent(new Event("auth:logout"))
    delete original.headers.Authorization
    return client(original)
  },
)

/** Human readable message out of an API error. */
export function errorMessage(error, fallback = "Something went wrong. Please try again.") {
  const data = error?.response?.data
  if (!data) return error?.message === "Network Error" ? "Cannot reach the server." : fallback
  if (typeof data.detail === "string") return data.detail
  const first = Object.values(data).flat()[0]
  return typeof first === "string" ? first : fallback
}

export default client
