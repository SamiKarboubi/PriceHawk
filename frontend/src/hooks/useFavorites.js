import { useCallback, useEffect, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { api, errorMessage } from "../api"
import { useAuth } from "../context/AuthContext"
import { useToast } from "../context/ToastContext"

/**
 * Favorite state shared by every product listing.
 * Toggling is optimistic: the heart flips immediately and rolls back on error.
 */
export function useFavorites() {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [ids, setIds] = useState(() => new Set())

  useEffect(() => {
    if (!user) {
      setIds(new Set())
      return
    }
    let active = true
    api
      .favorites()
      .then((favorites) => active && setIds(new Set(favorites.map((favorite) => favorite.product.id))))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [user])

  const update = (id, add) =>
    setIds((current) => {
      const next = new Set(current)
      if (add) next.add(id)
      else next.delete(id)
      return next
    })

  const toggle = useCallback(
    async (product) => {
      if (!user) {
        toast.info("Sign in to keep track of your favorite products.")
        navigate("/login", { state: { from: location } })
        return
      }
      const wasFavorite = ids.has(product.id)
      update(product.id, !wasFavorite)
      try {
        if (wasFavorite) await api.removeFavorite(product.id)
        else await api.addFavorite(product.id)
        toast.success(wasFavorite ? "Removed from your favorites." : "Added to your favorites.")
      } catch (error) {
        update(product.id, wasFavorite)
        toast.error(errorMessage(error))
      }
    },
    [user, ids, toast, navigate, location],
  )

  const isFavorite = useCallback((id) => ids.has(id), [ids])

  return { isFavorite, toggle }
}
