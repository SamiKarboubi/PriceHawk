import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { api } from "../api"
import { tokenStore } from "../api/client"

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  /** Ask the API who the stored token belongs to. */
  const loadUser = useCallback(async () => {
    if (!tokenStore.access && !tokenStore.refresh) {
      setUser(null)
      return null
    }
    try {
      const me = await api.me()
      const current = me.authenticated
        ? { username: me.username, email: me.email, isSuperuser: me.is_superuser }
        : null
      setUser(current)
      return current
    } catch {
      setUser(null)
      return null
    }
  }, [])

  useEffect(() => {
    loadUser().finally(() => setLoading(false))
  }, [loadUser])

  // The API client fires this event when the session cannot be refreshed.
  useEffect(() => {
    const onLogout = () => setUser(null)
    window.addEventListener("auth:logout", onLogout)
    return () => window.removeEventListener("auth:logout", onLogout)
  }, [])

  const login = useCallback(
    async (username, password) => {
      tokenStore.save(await api.login(username, password))
      return loadUser()
    },
    [loadUser],
  )

  const register = useCallback(
    async (payload) => {
      tokenStore.save(await api.register(payload))
      return loadUser()
    },
    [loadUser],
  )

  const logout = useCallback(() => {
    tokenStore.clear()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
