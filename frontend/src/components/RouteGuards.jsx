import { Navigate, useLocation } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import { Spinner } from "./Feedback"

function FullPageSpinner() {
  return (
    <div className="grid min-h-[60vh] place-items-center text-brand-600">
      <Spinner className="h-8 w-8" />
    </div>
  )
}

/** Renders its children for signed-in users, redirects to /login otherwise. */
export function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullPageSpinner />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return children
}

/** Renders its children for superusers only. Waits for the session check first. */
export function RequireAdmin({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <FullPageSpinner />
  if (!user?.isSuperuser) return <Navigate to="/" replace />
  return children
}
